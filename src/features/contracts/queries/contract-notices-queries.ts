import { queryOptions } from "@tanstack/react-query";

import type { ApiClient } from "@/shared/lib/api/create-client";

import { listContractNotices } from "../api/contract-notices";

export const contractNoticesKey = ["contracts", "notices"] as const;

export function contractNoticesQueryOptions(client: ApiClient) {
  return queryOptions({
    queryKey: contractNoticesKey,
    queryFn: ({ signal }) => listContractNotices(client, signal),
    // A failed list shows "Tentar de novo" at once.
    retry: false,
  });
}
