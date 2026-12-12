import { z } from "zod";

import type { ApiClient } from "@/shared/lib/api/create-client";

import { contractListSchema } from "../types/contract";

export const NOTICES_PATH = "api/v1/contracts/notices";

// Same item as the contracts list: the API owns which ones have a pending
// notice and the situation label.
export async function listContractNotices(
  client: ApiClient,
  signal?: AbortSignal,
) {
  const { items } = await client.request(NOTICES_PATH, {
    schema: contractListSchema,
    signal,
  });

  return items;
}

// The API answers without a body and records who handled it and when.
export function markNoticeHandled(client: ApiClient, contractId: string) {
  return client.request(
    `api/v1/contracts/${encodeURIComponent(contractId)}/notice-handled`,
    { method: "POST", schema: z.unknown() },
  );
}
