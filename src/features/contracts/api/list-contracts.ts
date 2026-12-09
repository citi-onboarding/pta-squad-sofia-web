import type { ApiClient } from "@/shared/lib/api/create-client";

import { contractListSchema } from "../types/contract";

export const CONTRACTS_PATH = "api/v1/contracts";

// The API sorts the list and computes each situation for today in Recife; the
// portal keeps its order.
export async function listContracts(client: ApiClient, signal?: AbortSignal) {
  const { items } = await client.request(CONTRACTS_PATH, {
    schema: contractListSchema,
    signal,
  });

  return items;
}
