import { queryOptions } from "@tanstack/react-query";

import type { ApiClient } from "@/shared/lib/api/create-client";

import {
  discardProposal,
  extractAgain,
  getProposal,
  listProposals,
  saveProposal,
} from "../api/contract-proposals";
import type { ProposalStatus, SaveItem } from "../types/contract-proposal";

// While the API reads the PDF, the review asks again every 3 s, for up to
// 2 minutes of waiting (task owner, 2026-12-09).
export const READING_POLL_MS = 3_000;
export const READING_WAIT_LIMIT_MS = 120_000;

// Under "contracts", so a save refreshes the list and the queue together.
export const proposalQueryKeys = {
  queue: ["contracts", "proposals", "queue"] as const,
  detail: (documentId: string) =>
    ["contracts", "proposals", "detail", documentId] as const,
};

export function proposalQueueQueryOptions(client: ApiClient) {
  return queryOptions({
    queryKey: proposalQueryKeys.queue,
    queryFn: ({ signal }) => listProposals(client, signal),
    retry: false,
  });
}

// polling: whether a proposal still being read is asked for again.
export function proposalQueryOptions(
  client: ApiClient,
  documentId: string,
  polling: boolean,
) {
  return queryOptions({
    queryKey: proposalQueryKeys.detail(documentId),
    queryFn: ({ signal }) => getProposal(client, documentId, signal),
    retry: false,
    refetchInterval: (query) =>
      polling && query.state.data?.status === ("EXTRACTING" as ProposalStatus)
        ? READING_POLL_MS
        : false,
  });
}

export function saveProposalMutationOptions(
  client: ApiClient,
  documentId: string,
) {
  return {
    mutationFn: (items: SaveItem[]) => saveProposal(client, documentId, items),
  };
}

export function discardProposalMutationOptions(
  client: ApiClient,
  documentId: string,
) {
  return { mutationFn: () => discardProposal(client, documentId) };
}

export function extractAgainMutationOptions(
  client: ApiClient,
  documentId: string,
) {
  return { mutationFn: () => extractAgain(client, documentId) };
}
