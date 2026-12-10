import { queryOptions } from "@tanstack/react-query";

import type { ApiClient } from "@/shared/lib/api/create-client";

import { getOrderProposal } from "../api/order-proposal";

export const ORDER_POLL_MS = 2_000;
// The review stops asking after 2 minutes of reading, as the contract review
// does (S3-06), and offers to read again.
export const READING_WAIT_LIMIT_MS = 120_000;

export function orderProposalQueryKey(documentId: string) {
  return ["order-proposal", documentId] as const;
}

// Read again while the API is still reading the order and polling is on.
export function orderProposalQueryOptions(
  client: ApiClient,
  documentId: string,
  pollMs = ORDER_POLL_MS,
  polling = true,
) {
  return queryOptions({
    queryKey: orderProposalQueryKey(documentId),
    queryFn: () => getOrderProposal(client, documentId),
    retry: false,
    refetchOnWindowFocus: false,
    refetchInterval: (query) =>
      polling && query.state.data?.status === "EXTRACTING" ? pollMs : false,
  });
}
