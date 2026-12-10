import type { Page } from "@playwright/test";

import { historyLoad } from "../../src/features/historical-load/__tests__/history-load-fixtures";
import { syncRuns } from "../../src/features/erp-sync/__tests__/sync-runs-fixtures";

// The two administrator reads (S3-09), with fictitious data. Call it after
// simulateApi, so these answers take precedence.
export async function simulateAdmin(page: Page) {
  const admin = {
    calls: [] as string[],
    // null: the load never ran.
    load: historyLoad() as ReturnType<typeof historyLoad> | null,
    runs: syncRuns(),
  };
  await page.route(/:3001\/api\/v1\/admin\//, (route) => {
    if (route.request().method() === "OPTIONS") {
      return route.fulfill({ status: 204 });
    }
    const { pathname } = new URL(route.request().url());
    admin.calls.push(pathname);
    const body = pathname.endsWith("/history-load") ? admin.load : admin.runs;
    return route.fulfill({
      status: body === null ? 404 : 200,
      contentType: "application/json",
      body: JSON.stringify(body ?? { status: 404 }),
    });
  });
  return admin;
}
