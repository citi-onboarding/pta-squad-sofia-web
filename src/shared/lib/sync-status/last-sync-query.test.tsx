import { QueryClientProvider, useQuery } from "@tanstack/react-query";
import type { QueryClient } from "@tanstack/react-query";
import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createApiClient } from "@/shared/lib/api/create-client";
import type { ApiClient } from "@/shared/lib/api/create-client";
import { createQueryClient } from "@/shared/lib/query/create-query-client";
import { setErrorReporter } from "@/shared/lib/report-error";

import { lastSyncQueryOptions } from "./last-sync-query";

const MINUTE_MS = 60_000;
const FIRST_TIME = "2026-12-01T12:50:00Z";
const SECOND_TIME = "2026-12-01T13:50:00Z";

function Screen({ client }: { client: ApiClient }) {
  const { data } = useQuery(lastSyncQueryOptions(client));

  return <p>{data ?? "no time"}</p>;
}

function respondWithTime(time: string) {
  return Response.json({ lastSuccessfulSyncAt: time });
}

function setup() {
  const fetchMock = vi.fn<typeof fetch>(async () =>
    respondWithTime(FIRST_TIME),
  );
  const client = createApiClient({
    baseUrl: "http://localhost:3001",
    fetch: fetchMock,
  });
  const queryClient = createQueryClient();

  return { fetchMock, client, queryClient };
}

function screens(queryClient: QueryClient, client: ApiClient, count: number) {
  return (
    <QueryClientProvider client={queryClient}>
      {Array.from({ length: count }, (_, index) => (
        <Screen key={index} client={client} />
      ))}
    </QueryClientProvider>
  );
}

async function advance(ms: number) {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
}

async function returnToTab() {
  await act(async () => {
    window.dispatchEvent(new Event("visibilitychange"));
    await vi.advanceTimersByTimeAsync(0);
  });
}

describe("lastSyncQueryOptions", () => {
  const reporter = vi.fn();
  let restoreReporter: () => void;

  beforeEach(() => {
    vi.useFakeTimers({ now: new Date("2026-12-01T13:00:00Z") });
    reporter.mockReset();
    restoreReporter = setErrorReporter(reporter);
  });

  afterEach(() => {
    restoreReporter();
    vi.useRealTimers();
  });

  it("calls the API once for three badges on the same screen", async () => {
    const { fetchMock, client, queryClient } = setup();

    render(screens(queryClient, client, 3));
    await advance(10);

    expect(screen.getAllByText(FIRST_TIME)).toHaveLength(3);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("fetches again when the person returns to the tab, even with a recent time", async () => {
    const { fetchMock, client, queryClient } = setup();
    render(screens(queryClient, client, 1));
    await advance(10_000);
    fetchMock.mockImplementation(async () => respondWithTime(SECOND_TIME));

    await returnToTab();
    await advance(10);

    expect(screen.getByText(SECOND_TIME)).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("fetches again when a screen opens with a time from 5 minutes ago", async () => {
    const { fetchMock, client, queryClient } = setup();
    const { rerender } = render(screens(queryClient, client, 1));
    await advance(5 * MINUTE_MS + 100);
    fetchMock.mockImplementation(async () => respondWithTime(SECOND_TIME));

    rerender(screens(queryClient, client, 2));
    await advance(10);

    expect(screen.getAllByText(SECOND_TIME)).toHaveLength(2);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("keeps the same time when a screen opens less than 5 minutes later", async () => {
    const { fetchMock, client, queryClient } = setup();
    const { rerender } = render(screens(queryClient, client, 1));
    await advance(5 * MINUTE_MS - 1_000);

    rerender(screens(queryClient, client, 2));
    await advance(10);

    expect(screen.getAllByText(FIRST_TIME)).toHaveLength(2);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("makes no request by itself while the person does nothing for 20 minutes", async () => {
    const { fetchMock, client, queryClient } = setup();
    render(screens(queryClient, client, 1));

    await advance(20 * MINUTE_MS);

    expect(screen.getByText(FIRST_TIME)).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("records only the error type and status, without text written by the API", async () => {
    const { fetchMock, client, queryClient } = setup();
    fetchMock.mockImplementation(async () =>
      Response.json(
        { message: "cliente 12.345.678/0001-90", detail: "Maracatu" },
        { status: 500 },
      ),
    );

    render(screens(queryClient, client, 1));
    await advance(10);

    const [error, context] = reporter.mock.calls[0] as [Error, unknown];
    expect(context).toEqual({ type: "ApiError", status: 500 });
    expect(error.message).toBe("Last synchronization time is unavailable.");
    expect(error.cause).toBeUndefined();
    expect(JSON.stringify({ ...error, context })).not.toMatch(/345|Maracatu/);
  });

  it("has no effect when it is cancelled before the API refuses the session", async () => {
    const onUnauthorized = vi.fn();
    let refuse: () => void = () => undefined;
    const client = createApiClient({
      baseUrl: "http://localhost:3001",
      onUnauthorized,
      fetch: (_url, init) =>
        new Promise((resolve, reject) => {
          init?.signal?.addEventListener("abort", () =>
            reject(init.signal?.reason),
          );
          refuse = () => resolve(new Response(null, { status: 401 }));
        }),
    });
    const queryClient = createQueryClient();
    const { unmount } = render(screens(queryClient, client, 1));
    await advance(10);

    unmount();
    await act(async () => {
      await queryClient.cancelQueries();
    });
    refuse();
    await advance(10);

    expect(onUnauthorized).not.toHaveBeenCalled();
    expect(reporter).not.toHaveBeenCalled();
  });

  it("does not turn a failure into an empty time", async () => {
    const { fetchMock, client, queryClient } = setup();
    fetchMock.mockImplementation(
      async () => new Response(null, { status: 401 }),
    );

    await expect(
      queryClient.fetchQuery(lastSyncQueryOptions(client)),
    ).rejects.toMatchObject({ status: 401 });
  });

  it("records each failure once and does not retry", async () => {
    const { fetchMock, client, queryClient } = setup();
    fetchMock.mockImplementation(
      async () => new Response(null, { status: 503 }),
    );

    render(screens(queryClient, client, 3));
    await advance(MINUTE_MS);

    expect(reporter).toHaveBeenCalledTimes(1);
    expect(reporter.mock.calls[0]?.[1]).toEqual({
      type: "ApiError",
      status: 503,
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(screen.getAllByText("no time")).toHaveLength(3);
  });
});
