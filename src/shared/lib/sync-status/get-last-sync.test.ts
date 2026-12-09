import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";

import { createApiClient } from "@/shared/lib/api/create-client";
import { ApiContractError, ApiError } from "@/shared/lib/api/errors";
import { server } from "@/shared/testing/msw/server";

import { getLastSync } from "./get-last-sync";

const API_URL = "http://localhost:3001";
const STATUS_URL = `${API_URL}/api/v1/erp-sync/status`;

function respondWith(body: Record<string, unknown>) {
  server.use(http.get(STATUS_URL, () => HttpResponse.json(body)));
}

function respondWithStatus(status: number) {
  server.use(http.get(STATUS_URL, () => new HttpResponse(null, { status })));
}

describe("getLastSync", () => {
  it("returns the time from the synchronization status endpoint", async () => {
    respondWith({ lastSuccessfulSyncAt: "2026-12-01T12:50:00Z" });

    await expect(
      getLastSync(createApiClient({ baseUrl: API_URL })),
    ).resolves.toBe("2026-12-01T12:50:00Z");
  });

  it("returns null when the ERP was never synchronized", async () => {
    respondWith({ lastSuccessfulSyncAt: null });

    await expect(
      getLastSync(createApiClient({ baseUrl: API_URL })),
    ).resolves.toBeNull();
  });

  it.each([
    ["has another shape", { hora: 123 }],
    [
      "has a time without time zone",
      { lastSuccessfulSyncAt: "2026-12-01T12:50:00" },
    ],
    ["has text that is not a time", { lastSuccessfulSyncAt: "ontem" }],
    [
      "has a time with microseconds",
      { lastSuccessfulSyncAt: "2026-12-01T12:50:00.123456Z" },
    ],
    [
      "has a day that does not exist",
      { lastSuccessfulSyncAt: "2026-02-30T12:50:00Z" },
    ],
  ])("rejects a response that %s", async (_case, body) => {
    respondWith(body);

    await expect(
      getLastSync(createApiClient({ baseUrl: API_URL })),
    ).rejects.toBeInstanceOf(ApiContractError);
  });

  it("rejects when the API does not respond with success", async () => {
    respondWithStatus(503);

    const error: unknown = await getLastSync(
      createApiClient({ baseUrl: API_URL }),
    ).catch((reason: unknown) => reason);

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 503 });
  });

  it("triggers the session handling of the client when the session is refused", async () => {
    const onUnauthorized = vi.fn();
    respondWithStatus(401);

    await expect(
      getLastSync(createApiClient({ baseUrl: API_URL, onUnauthorized })),
    ).rejects.toThrow();
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
  });
});
