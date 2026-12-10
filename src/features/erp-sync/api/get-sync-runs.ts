import type { ApiClient } from "@/shared/lib/api/create-client";

import { syncRunsSchema } from "../types/sync-runs";

export const SYNC_RUNS_PATH = "api/v1/admin/sync-runs";

export function getSyncRuns(client: ApiClient, signal?: AbortSignal) {
  return client.request(SYNC_RUNS_PATH, { schema: syncRunsSchema, signal });
}
