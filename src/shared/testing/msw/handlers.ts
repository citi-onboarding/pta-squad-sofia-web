import { http, HttpResponse } from "msw";
import type { HttpHandler } from "msw";

// Default API responses shared by every test. Override them per test with `server.use`.
export const handlers: HttpHandler[] = [
  http.get("*/health/live", () => HttpResponse.json({ status: "ok" })),
  http.get("*/api/v1/erp-sync/status", () =>
    HttpResponse.json({ lastSuccessfulSyncAt: null }),
  ),
];
