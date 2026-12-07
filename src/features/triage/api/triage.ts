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

// The API writes the messages. A new attempt is offered when it can work: a
// run that ended without a valid answer, or the triage unavailable for now.
// `unexpectedMessage` is the text when the API wrote none.
export function readTriageFailure(
  error: unknown,
  unexpectedMessage = TRIAGE_FAILED,
): TriageFailure {
  if (!(error instanceof ApiError)) {
    return { message: unexpectedMessage, canRetry: true };
  }
  const problem = triageFailureSchema.safeParse(error.body);
  if (!problem.success) {
    return { message: unexpectedMessage, canRetry: true };
  }
  const { detail, runStatus } = problem.data;
  if (error.status === 503 || runStatus !== undefined) {
    return { message: detail, canRetry: true };
  }
  if ([404, 409, 422].includes(error.status)) {
    return { message: detail, canRetry: false };
  }
  return { message: detail, canRetry: true };
}
