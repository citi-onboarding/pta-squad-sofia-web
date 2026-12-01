import { z } from "zod";

import type { ApiClient } from "@/shared/lib/api/create-client";
import { parseAbsolute } from "@/shared/lib/datetime";

export const SYNC_STATUS_PATH = "api/v1/erp-sync/status";

function isReadableTime(value: string) {
  try {
    parseAbsolute(value);
    return true;
  } catch {
    return false;
  }
}

const syncStatusSchema = z.object({
  lastSuccessfulSyncAt: z.string().refine(isReadableTime).nullable(),
});

export async function getLastSync(
  client: ApiClient,
  signal?: AbortSignal,
): Promise<string | null> {
  const { lastSuccessfulSyncAt } = await client.request(SYNC_STATUS_PATH, {
    schema: syncStatusSchema,
    signal,
  });

  return lastSuccessfulSyncAt;
}
