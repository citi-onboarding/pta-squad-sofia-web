import { QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { delay, http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { createApiClient } from "@/shared/lib/api/create-client";
import { createQueryClient } from "@/shared/lib/query/create-query-client";
import { server } from "@/shared/testing/msw/server";

import { ApiStatus } from "../components/api-status";

const API_URL = "http://localhost:3001";

function renderApiStatus({ timeoutMs = 10_000 }: { timeoutMs?: number } = {}) {
  const client = createApiClient({ baseUrl: API_URL, timeoutMs });

  render(
    <QueryClientProvider client={createQueryClient()}>
      <ApiStatus client={client} />
    </QueryClientProvider>,
  );
}

describe("ApiStatus", () => {
  it("shows that the API is online when the health check succeeds", async () => {
    renderApiStatus();

    expect(await screen.findByText("API online")).toBeInTheDocument();
  });

  it("shows a checking message while the health check is pending", () => {
    server.use(http.get(`${API_URL}/health/live`, () => delay("infinite")));
    renderApiStatus();

    expect(screen.getByText("Verificando API...")).toBeInTheDocument();
  });

  it.each([
    [
      "the API answers with an error",
      () => new HttpResponse(null, { status: 500 }),
    ],
    ["the API cannot be reached", () => HttpResponse.error()],
    [
      "the API returns an unexpected payload",
      () => HttpResponse.json({ status: "down" }),
    ],
  ])("shows that the API is offline when %s", async (_case, resolver) => {
    server.use(http.get(`${API_URL}/health/live`, resolver));
    renderApiStatus();

    expect(await screen.findByText("API fora do ar")).toBeInTheDocument();
  });

  it("shows that the API is offline when the health check times out", async () => {
    server.use(http.get(`${API_URL}/health/live`, () => delay("infinite")));
    renderApiStatus({ timeoutMs: 20 });

    expect(await screen.findByText("API fora do ar")).toBeInTheDocument();
  });
});
