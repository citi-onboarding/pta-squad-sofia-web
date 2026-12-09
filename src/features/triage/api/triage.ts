import type { ApiClient } from "@/shared/lib/api/create-client";
import { ApiError } from "@/shared/lib/api/errors";

import { triageFailureSchema, triageResultSchema } from "../types/triage";
import type { TriageResult } from "../types/triage";

// The agent may take up to the API's AGENT_TIMEOUT_MS (60 s) before answering.
export const TRIAGE_TIMEOUT_MS = 90_000;

function documentPath(documentId: string, action: "triage" | "customer") {
  return `api/v1/documents/${encodeURIComponent(documentId)}/${action}`;
}

export function startTriage(
  client: ApiClient,
  documentId: string,
): Promise<TriageResult> {
  return client.request(documentPath(documentId, "triage"), {
    method: "POST",
    schema: triageResultSchema,
    timeoutMs: TRIAGE_TIMEOUT_MS,
  });
}

export function chooseCustomer(
  client: ApiClient,
  documentId: string,
  customerCode: string,
): Promise<TriageResult> {
  return client.request(documentPath(documentId, "customer"), {
    method: "POST",
    body: { customerCode },
    schema: triageResultSchema,
  });
}

export type TriageFailure = { message: string; canRetry: boolean };

export const TRIAGE_FAILED =
  "Não foi possível fazer a triagem agora. Tente de novo.";
export const CHOICE_FAILED =
  "Não foi possível salvar a escolha. Tente de novo.";

// The API answers in English with a stable code. The screen shows the
// Portuguese text of the code, never the API's detail. A new attempt is
// offered when it can work. `unexpectedMessage` is the text for an unknown
// code or an answer without a problem body.
const failureByCode: Record<string, TriageFailure> = {
  triage_invalid_output: {
    message: "Não conseguimos analisar este documento. Tente de novo.",
    canRetry: true,
  },
  triage_limit_reached: {
    message: "A análise parou no limite antes de terminar. Tente de novo.",
    canRetry: true,
  },
  triage_timeout: {
    message: "A análise demorou demais e parou. Tente de novo.",
    canRetry: true,
  },
  triage_unavailable: {
    message: "A triagem automática está indisponível agora.",
    canRetry: true,
  },
  document_unreadable: {
    message: "Não foi possível ler este arquivo. Envie o documento de novo.",
    canRetry: false,
  },
  document_not_found: { message: "Documento não encontrado.", canRetry: false },
  triage_not_found: {
    message: "Este documento ainda não foi triado.",
    canRetry: false,
  },
  // The page may give up (TRIAGE_TIMEOUT_MS) before the API frees a running
  // triage, and another tab may have started it. A new attempt is safe: once
  // the run ends, the API returns the saved result without a new run.
  triage_in_progress: {
    message:
      "A triagem deste documento ainda está em andamento. Tente de novo em alguns segundos.",
    canRetry: true,
  },
  customer_not_a_candidate: {
    message: "Escolha um cliente entre as opções da triagem.",
    canRetry: false,
  },
  customer_not_in_portfolio: {
    message: "Este cliente não está na sua carteira.",
    canRetry: false,
  },
  // A new attempt today would be refused again.
  triage_retry_limit: {
    message:
      "Este documento atingiu o limite de tentativas de hoje. Tente amanhã.",
    canRetry: false,
  },
};

export function readTriageFailure(
  error: unknown,
  unexpectedMessage = TRIAGE_FAILED,
): TriageFailure {
  const unexpected = { message: unexpectedMessage, canRetry: true };
  if (!(error instanceof ApiError)) return unexpected;
  const problem = triageFailureSchema.safeParse(error.body);
  if (!problem.success) return unexpected;
  return Object.hasOwn(failureByCode, problem.data.code)
    ? failureByCode[problem.data.code]
    : unexpected;
}
