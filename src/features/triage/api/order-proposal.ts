import type { ApiClient } from "@/shared/lib/api/create-client";
import { ApiError } from "@/shared/lib/api/errors";

import { orderProposalSchema } from "../types/order-proposal";
import { triageFailureSchema } from "../types/triage";
import type { LineDecision, OrderProposal } from "../types/order-proposal";

function proposalPath(documentId: string, action?: "extraction" | "confirm") {
  const base = `api/v1/order-proposals/${encodeURIComponent(documentId)}`;
  return action === undefined ? base : `${base}/${action}`;
}

export function getOrderProposal(
  client: ApiClient,
  documentId: string,
): Promise<OrderProposal> {
  return client.request(proposalPath(documentId), {
    schema: orderProposalSchema,
  });
}

export function extractOrderAgain(
  client: ApiClient,
  documentId: string,
): Promise<OrderProposal> {
  return client.request(proposalPath(documentId, "extraction"), {
    method: "POST",
    schema: orderProposalSchema,
  });
}

export function confirmOrderProposal(
  client: ApiClient,
  documentId: string,
  lines: LineDecision[],
): Promise<OrderProposal> {
  return client.request(proposalPath(documentId, "confirm"), {
    method: "POST",
    body: { lines },
    schema: orderProposalSchema,
  });
}

export const ORDER_UNEXPECTED =
  "Não foi possível concluir agora. Tente de novo.";

// The Portuguese text of each stable code; never the API's detail.
const messageByCode: Record<string, string> = {
  proposal_not_found: "Não foi possível ler os itens do pedido.",
  proposal_not_ready: "Esta proposta já foi usada ou ainda está sendo lida.",
  proposal_lines_mismatch:
    "A proposta mudou desde que você abriu. Recarregue a página.",
  line_needs_review: "Revise as linhas marcadas antes de criar o rascunho.",
  customer_missing: "O documento não tem cliente.",
  customer_not_active:
    "O cliente está bloqueado ou inativo e não pode comprar.",
  product_unavailable: "Um produto ficou indisponível. Revise as linhas.",
  quantity_out_of_range: "A quantidade deve ser de 1 a 9999.",
  too_many_items: "O pedido aceita até 50 itens.",
  no_items: "Deixe pelo menos um item no pedido.",
  order_not_in_portfolio: "Este cliente não é da sua carteira.",
  extraction_retry_limit:
    "Este documento atingiu o limite de tentativas de hoje. Tente amanhã.",
};

export function readOrderFailure(error: unknown): string {
  if (!(error instanceof ApiError)) return ORDER_UNEXPECTED;
  const problem = triageFailureSchema.safeParse(error.body);
  if (!problem.success) return ORDER_UNEXPECTED;
  return Object.hasOwn(messageByCode, problem.data.code)
    ? messageByCode[problem.data.code]
    : ORDER_UNEXPECTED;
}

export function isNotFound(error: unknown): boolean {
  return error instanceof ApiError && error.status === 404;
}
