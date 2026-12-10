import { queryOptions } from "@tanstack/react-query";

import type { ApiClient } from "@/shared/lib/api/create-client";

import { getHistoryLoad } from "../api/get-history-load";

export function historyLoadQueryOptions(client: ApiClient) {
  return queryOptions({
    queryKey: ["historical-load", "latest"],
    queryFn: ({ signal }) => getHistoryLoad(client, signal),
    // A failed read offers "Tentar novamente" at once.
    retry: false,
  });
}
