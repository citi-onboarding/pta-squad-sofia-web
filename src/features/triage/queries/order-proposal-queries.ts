import { queryOptions } from "@tanstack/react-query";

import type { ApiClient } from "@/shared/lib/api/create-client";

import { getOrderProposal } from "../api/order-proposal";

export const ORDER_POLL_MS = 2_000;

export function orderProposalQueryKey(documentId: string) {
  return ["order-proposal", documentId] as const;
}

// Read again while the API is still reading the order.
export function orderProposalQueryOptions(
  client: ApiClient,
  documentId: string,
  pollMs = ORDER_POLL_MS,
) {
  return queryOptions({
    queryKey: orderProposalQueryKey(documentId),
    queryFn: () => getOrderProposal(client, documentId),
    retry: false,
    refetchOnWindowFocus: false,
    refetchInterval: (query) =>
      query.state.data?.status === "EXTRACTING" ? pollMs : false,
  });
}
