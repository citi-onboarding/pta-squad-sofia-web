import type { ApiClient } from "@/shared/lib/api/create-client";

import { decisionResultSchema } from "../types/finance-approval";

export function refuseOrder(
  client: ApiClient,
  orderId: string,
  reason: string,
) {
  return client.request(
    `api/v1/approvals/${encodeURIComponent(orderId)}/refuse`,
    { method: "POST", body: { reason }, schema: decisionResultSchema },
  );
}
