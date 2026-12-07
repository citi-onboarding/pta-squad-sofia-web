import { queryOptions } from "@tanstack/react-query";

import type { ApiClient } from "@/shared/lib/api/create-client";

import { startTriage } from "../api/triage";

export function triageQueryKey(documentId: string) {
  return ["triage", documentId] as const;
}

// One run per document: no automatic retry and no refetch. "Tentar de novo"
// calls refetch on purpose. No abort signal: leaving the page does not stop a
// run the API already started.
export function triageQueryOptions(client: ApiClient, documentId: string) {
  return queryOptions({
    queryKey: triageQueryKey(documentId),
    queryFn: () => startTriage(client, documentId),
    retry: false,
    staleTime: Infinity,
    gcTime: Infinity,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
}
