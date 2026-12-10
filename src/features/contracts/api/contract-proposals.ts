import type { ApiClient } from "@/shared/lib/api/create-client";

import {
  proposalDetailSchema,
  proposalQueueSchema,
} from "../types/contract-proposal";
import type { SaveItem } from "../types/contract-proposal";

export const PROPOSALS_PATH = "api/v1/contract-proposals";

function proposalPath(documentId: string, action?: string) {
  const path = `${PROPOSALS_PATH}/${encodeURIComponent(documentId)}`;
  return action === undefined ? path : `${path}/${action}`;
}

// The sales manager's "Para conferir" queue.
export async function listProposals(client: ApiClient, signal?: AbortSignal) {
  const { items } = await client.request(PROPOSALS_PATH, {
    schema: proposalQueueSchema,
    signal,
  });
  return items;
}

export function getProposal(
  client: ApiClient,
  documentId: string,
  signal?: AbortSignal,
) {
  return client.request(proposalPath(documentId), {
    schema: proposalDetailSchema,
    signal,
  });
}

export function saveProposal(
  client: ApiClient,
  documentId: string,
  items: SaveItem[],
) {
  return client.request(proposalPath(documentId, "save"), {
    method: "POST",
    body: { items },
    schema: proposalDetailSchema,
  });
}

export function discardProposal(client: ApiClient, documentId: string) {
  return client.request(proposalPath(documentId, "discard"), {
    method: "POST",
    schema: proposalDetailSchema,
  });
}

// "Tentar de novo": the API reads the PDF again when the reading failed or
// is stuck, and answers the current state otherwise.
export function extractAgain(client: ApiClient, documentId: string) {
  return client.request(proposalPath(documentId, "extraction"), {
    method: "POST",
    schema: proposalDetailSchema,
  });
}
