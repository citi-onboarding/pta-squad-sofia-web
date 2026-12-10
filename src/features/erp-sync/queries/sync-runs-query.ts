import { queryOptions } from "@tanstack/react-query";

import type { ApiClient } from "@/shared/lib/api/create-client";

import { getSyncRuns } from "../api/get-sync-runs";

export function syncRunsQueryOptions(client: ApiClient) {
  return queryOptions({
    queryKey: ["erp-sync", "runs"],
    queryFn: ({ signal }) => getSyncRuns(client, signal),
    retry: false,
  });
}
