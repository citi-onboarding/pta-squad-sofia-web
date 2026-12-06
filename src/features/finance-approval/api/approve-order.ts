import type { ApiClient } from "@/shared/lib/api/create-client";

import { approveResultSchema } from "../types/finance-approval";

// The approval sends the ERP right after it, so it gets the send's time.
const APPROVE_TIMEOUT_MS = 60_000;

// No body: the approved amount is the order total at the API (card S2-08).
export function approveOrder(client: ApiClient, orderId: string) {
  return client.request(
    `api/v1/approvals/${encodeURIComponent(orderId)}/approve`,
    {
      method: "POST",
      schema: approveResultSchema,
      timeoutMs: APPROVE_TIMEOUT_MS,
    },
  );
}
