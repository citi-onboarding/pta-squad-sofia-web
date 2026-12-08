import type { ApiClient } from "@/shared/lib/api/create-client";

import { decisionResultSchema } from "../types/finance-approval";

export function cancelBlockedOrder(
  client: ApiClient,
  orderId: string,
  reason: string,
) {
  return client.request(
    `api/v1/orders/${encodeURIComponent(orderId)}/cancel-blocked`,
    { method: "POST", body: { reason }, schema: decisionResultSchema },
  );
}
