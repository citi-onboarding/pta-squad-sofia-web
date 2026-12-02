import { onlineManager, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import { delay, http, HttpResponse } from "msw";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createApiClient } from "@/shared/lib/api/create-client";
import { createQueryClient } from "@/shared/lib/query/create-query-client";
import { setErrorReporter } from "@/shared/lib/report-error";
import { server } from "@/shared/testing/msw/server";

import { useLastSync } from "./use-last-sync";

const API_URL = "http://localhost:3001";
const STATUS_URL = `${API_URL}/api/v1/erp-sync/status`;
const TIME = "2026-12-01T12:50:00Z";

function renderUseLastSync() {
  const client = createApiClient({ baseUrl: API_URL });
  const queryClient = createQueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );

  return renderHook(() => useLastSync(client), { wrapper });
}

function respondWith(body: Record<string, unknown>) {
  server.use(http.get(STATUS_URL, () => HttpResponse.json(body)));
}

function respondWithStatus(status: number) {
  server.use(http.get(STATUS_URL, () => new HttpResponse(null, { status })));
}

describe("useLastSync", () => {
  const reporter = vi.fn();
  let restoreReporter: () => void;

  beforeEach(() => {
    reporter.mockReset();
    restoreReporter = setErrorReporter(reporter);
  });

  afterEach(() => {
    restoreReporter();
    onlineManager.setOnline(true);
  });

  it("has no value while the time loads for the first time", async () => {
    server.use(
      http.get(STATUS_URL, async () => {
        await delay(30);
        return HttpResponse.json({ lastSuccessfulSyncAt: TIME });
      }),
    );

    const { result } = renderUseLastSync();

    expect(result.current).toBeUndefined();
    await waitFor(() => expect(result.current).toBe(TIME));
  });

  it("returns null when the ERP was never synchronized", async () => {
    respondWith({ lastSuccessfulSyncAt: null });

    const { result } = renderUseLastSync();

    await waitFor(() => expect(result.current).toBeNull());
    expect(reporter).not.toHaveBeenCalled();
  });

  it("returns null and records the error when the API does not respond", async () => {
    respondWithStatus(503);

    const { result } = renderUseLastSync();

    await waitFor(() => expect(result.current).toBeNull());
    expect(reporter.mock.calls[0]?.[1]).toEqual({
      type: "ApiError",
      status: 503,
    });
  });

  it("returns null and records the contract error for an unexpected response", async () => {
    respondWith({ hora: 123 });

    const { result } = renderUseLastSync();

    await waitFor(() => expect(result.current).toBeNull());
    expect(reporter.mock.calls[0]?.[1]).toEqual({
      type: "ApiContractError",
      status: 200,
    });
  });

  it("returns null and records the error when the person is offline on the first load", async () => {
    server.use(http.get(STATUS_URL, () => HttpResponse.error()));
    onlineManager.setOnline(false);

    const { result } = renderUseLastSync();

    await waitFor(() => expect(result.current).toBeNull());
    expect(reporter.mock.calls[0]?.[1]).toEqual({ type: "TypeError" });
  });

  it("returns null when the person is offline on return to the tab", async () => {
    respondWith({ lastSuccessfulSyncAt: TIME });
    const { result } = renderUseLastSync();
    await waitFor(() => expect(result.current).toBe(TIME));
    server.use(http.get(STATUS_URL, () => HttpResponse.error()));
    onlineManager.setOnline(false);

    act(() => {
      window.dispatchEvent(new Event("visibilitychange"));
    });

    await waitFor(() => expect(result.current).toBeNull());
    expect(reporter).toHaveBeenCalledTimes(1);
  });

  it("stays null while it tries again after a first failure", async () => {
    let respond: () => void = () => undefined;
    let newAttempt = false;
    respondWithStatus(503);
    const { result } = renderUseLastSync();
    await waitFor(() => expect(result.current).toBeNull());
    server.use(
      http.get(STATUS_URL, async () => {
        newAttempt = true;
        await new Promise<void>((resolve) => {
          respond = resolve;
        });
        return HttpResponse.json({ lastSuccessfulSyncAt: TIME });
      }),
    );

    act(() => {
      window.dispatchEvent(new Event("visibilitychange"));
    });
    await waitFor(() => expect(newAttempt).toBe(true));

    expect(result.current).toBeNull();
    respond();
    await waitFor(() => expect(result.current).toBe(TIME));
  });

  it("returns null when a request fails after a time was shown", async () => {
    respondWith({ lastSuccessfulSyncAt: TIME });
    const { result } = renderUseLastSync();
    await waitFor(() => expect(result.current).toBe(TIME));
    respondWithStatus(503);

    act(() => {
      window.dispatchEvent(new Event("visibilitychange"));
    });

    await waitFor(() => expect(result.current).toBeNull());
  });
});
