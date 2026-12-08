import type { ApiClient } from "@/shared/lib/api/create-client";

import { forwardResultSchema } from "../types/finance-approval";

export function forwardOrder(
  client: ApiClient,
  orderId: string,
  justification: string,
) {
  return client.request(
    `api/v1/orders/${encodeURIComponent(orderId)}/forward`,
    { method: "POST", body: { justification }, schema: forwardResultSchema },
  );
}
