import { z } from "zod";

import { ApiError } from "@/shared/lib/api/errors";

// What a refused save, discard or read-again means for the sales manager.
// Read by the stable code; the API's English detail is never shown.
const problemSchema = z.object({
  code: z.string().optional(),
  number: z.string().optional(),
  fields: z.array(z.object({ item: z.int(), field: z.string() })).optional(),
});

export type MissingField = { item: number; field: string };

export type ReviewFailure = {
  message: string;
  fields: MissingField[];
  offerCustomerChange: boolean;
  noAccess: boolean;
};

const GENERIC = "Não foi possível concluir agora. Tente de novo.";
const BAD_VALUE = "Algum valor não pode ser salvo. Confira os campos.";

const MESSAGES: Record<string, string> = {
  proposal_not_found: "Este documento não tem contrato para conferir.",
  proposal_not_pending:
    "Este contrato já foi salvo ou descartado, ou ainda está sendo lido. Recarregue a página.",
  proposal_customer_missing: "Escolha o cliente do documento antes de salvar.",
  proposal_incomplete: "Preencha os campos obrigatórios.",
  proposal_items_mismatch:
    "O contrato mudou desde que a página abriu. Recarregue a página.",
  contract_duplicate: "Este contrato ou aditivo já está salvo.",
  contract_customer_mismatch: "O contrato salvo é de outro cliente.",
  contract_invalid_dates: "As datas ou o aviso prévio não são válidos.",
  contracts_unavailable:
    "Não é possível salvar contratos agora. Tente mais tarde.",
  extraction_retry_limit:
    "Este contrato atingiu o limite de leituras de hoje. Tente amanhã.",
  triage_unavailable:
    "A leitura de documentos está indisponível agora. Tente mais tarde.",
};

function messageOf(status: number, code?: string, number?: string) {
  if (code === "base_contract_not_saved") {
    return number === undefined
      ? "O contrato deste aditivo ainda não foi salvo."
      : `O contrato ${number} deste aditivo ainda não foi salvo.`;
  }
  const known = code === undefined ? undefined : MESSAGES[code];
  if (known !== undefined) return known;
  return status === 400 ? BAD_VALUE : GENERIC;
}

export function readReviewFailure(error: unknown): ReviewFailure {
  if (!(error instanceof ApiError)) {
    return {
      message: GENERIC,
      fields: [],
      offerCustomerChange: false,
      noAccess: false,
    };
  }
  const parsed = problemSchema.safeParse(error.body);
  const problem = parsed.success ? parsed.data : {};
  return {
    message: messageOf(error.status, problem.code, problem.number),
    fields: problem.fields ?? [],
    offerCustomerChange: problem.code === "proposal_customer_missing",
    noAccess: error.status === 403,
  };
}
