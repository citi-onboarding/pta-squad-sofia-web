import { queryOptions } from "@tanstack/react-query";

import type { ApiClient } from "@/shared/lib/api/create-client";

import { listContracts } from "../api/list-contracts";

// The request has no input, so the key has none.
export function contractsQueryOptions(client: ApiClient) {
  return queryOptions({
    queryKey: ["contracts", "list"],
    queryFn: ({ signal }) => listContracts(client, signal),
    // A failed list shows "Tentar de novo" at once instead of retrying silently.
    retry: false,
  });
}
