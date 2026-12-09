import type { ApiClient } from "@/shared/lib/api/create-client";
import { ApiError } from "@/shared/lib/api/errors";

import {
  priceChangedSchema,
  problemSchema,
  submissionResultSchema,
} from "../types/order-submission";
import type { PriceChange, SubmissionResult } from "../types/order-submission";

// A send checks the customer in the ERP and may wait for another send of the
// same customer, so it gets more time than an ordinary request.
export const SEND_TIMEOUT_MS = 60_000;

function orderPath(orderId: string, action: "submit" | "retry" | "edit") {
  return `api/v1/orders/${encodeURIComponent(orderId)}/${action}`;
}

export function submitOrder(
  client: ApiClient,
  orderId: string,
  expectedVersion: number,
): Promise<SubmissionResult> {
  return client.request(orderPath(orderId, "submit"), {
    method: "POST",
    body: { expectedVersion },
    schema: submissionResultSchema,
    timeoutMs: SEND_TIMEOUT_MS,
  });
}

export function retryOrder(
  client: ApiClient,
  orderId: string,
): Promise<SubmissionResult> {
  return client.request(orderPath(orderId, "retry"), {
    method: "POST",
    schema: submissionResultSchema,
    timeoutMs: SEND_TIMEOUT_MS,
  });
}

export function editOrder(
  client: ApiClient,
  orderId: string,
): Promise<SubmissionResult> {
  return client.request(orderPath(orderId, "edit"), {
    method: "POST",
    schema: submissionResultSchema,
  });
}

export type SendFailure =
  | { kind: "price-changed"; change: PriceChange }
  | { kind: "customer-blocked"; message: string }
  | { kind: "erp-not-checked"; message: string }
  | { kind: "order-changed"; message: string }
  | { kind: "unexpected"; message: string };

const unexpectedMessage =
  "Não foi possível concluir agora. Tente de novo em instantes.";

// What a failed call means for the seller. The texts come from the API,
// which already writes them for the screen.
export function readSendFailure(error: unknown): SendFailure {
  if (!(error instanceof ApiError)) {
    return { kind: "unexpected", message: unexpectedMessage };
  }
  const priceChange = priceChangedSchema.safeParse(error.body);
  if (error.status === 409 && priceChange.success) {
    return { kind: "price-changed", change: priceChange.data };
  }
  const problem = problemSchema.safeParse(error.body);
  const detail = problem.success ? problem.data.detail : undefined;
  if (error.status === 422 && detail) {
    return { kind: "customer-blocked", message: detail };
  }
  if (error.status === 503) {
    return {
      kind: "erp-not-checked",
      message:
        detail ??
        "Não foi possível conferir o cliente no ERP agora. Nada foi enviado.",
    };
  }
  if (error.status === 409) {
    return {
      kind: "order-changed",
      message: "O pedido mudou; recarregue a página.",
    };
  }
  return { kind: "unexpected", message: unexpectedMessage };
}
