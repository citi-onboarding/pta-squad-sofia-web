import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { createApiClient } from "@/shared/lib/api/create-client";
import { server } from "@/shared/testing/msw/server";

import { getSyncRuns } from "../api/get-sync-runs";
import { API_URL, SYNC_RUNS_URL, syncRuns } from "./sync-runs-fixtures";

const client = createApiClient({ baseUrl: API_URL });

describe("getSyncRuns", () => {
  it("returns the runs", async () => {
    server.use(http.get(SYNC_RUNS_URL, () => HttpResponse.json(syncRuns())));

    await expect(getSyncRuns(client)).resolves.toEqual(syncRuns());
  });

  it("refuses a date without a time zone", async () => {
    server.use(
      http.get(SYNC_RUNS_URL, () =>
        HttpResponse.json({
          ...syncRuns(),
          lastSuccessAt: "2026-12-10T17:02:00",
        }),
      ),
    );

    await expect(getSyncRuns(client)).rejects.toThrow();
  });
});
