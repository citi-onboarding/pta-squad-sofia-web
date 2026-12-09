import { queryOptions } from "@tanstack/react-query";

import type { ApiClient } from "@/shared/lib/api/create-client";

import { getBlockedSummary } from "../api/get-blocked-summary";

export function blockedSummaryQueryOptions(client: ApiClient) {
  return queryOptions({
    queryKey: ["blocked-orders", "summary"] as const,
    queryFn: ({ signal }) => getBlockedSummary(client, signal),
    networkMode: "always",
    retry: false,
    refetchOnMount: "always",
    refetchOnWindowFocus: "always",
  });
}
