import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { createApiClient } from "@/shared/lib/api/create-client";
import { server } from "@/shared/testing/msw/server";

import { getHistoryLoad } from "../api/get-history-load";
import {
  API_URL,
  HISTORY_LOAD_URL,
  historyLoad,
} from "./history-load-fixtures";

const client = createApiClient({ baseUrl: API_URL });
const answer = (resolver: Parameters<typeof http.get>[1]) =>
  server.use(http.get(HISTORY_LOAD_URL, resolver));

describe("getHistoryLoad", () => {
  it("returns the report", async () => {
    answer(() => HttpResponse.json(historyLoad()));

    await expect(getHistoryLoad(client)).resolves.toEqual(historyLoad());
  });

  it("returns null when the load never ran", async () => {
    answer(() => HttpResponse.json({ status: 404 }, { status: 404 }));

    await expect(getHistoryLoad(client)).resolves.toBeNull();
  });

  it("refuses a report outside the agreed format", async () => {
    answer(() => HttpResponse.json({ ...historyLoad(), files: "none" }));

    await expect(getHistoryLoad(client)).rejects.toThrow();
  });
});
