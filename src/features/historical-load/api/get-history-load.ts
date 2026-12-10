import type { ApiClient } from "@/shared/lib/api/create-client";
import { ApiError } from "@/shared/lib/api/errors";

import { historyLoadSchema } from "../types/history-load";

export const HISTORY_LOAD_PATH = "api/v1/admin/history-load";

// null: the load never ran, which is an answer and not a failure.
export async function getHistoryLoad(client: ApiClient, signal?: AbortSignal) {
  try {
    return await client.request(HISTORY_LOAD_PATH, {
      schema: historyLoadSchema,
      signal,
    });
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}
