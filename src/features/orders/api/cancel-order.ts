import type { ApiClient } from "@/shared/lib/api/create-client";

import { orderSchema } from "../types/order";

import { orderPath } from "./create-order";

export function cancelOrder(client: ApiClient, id: string, reason: string) {
  return client.request(`${orderPath(id)}/cancel`, {
    method: "POST",
    body: { reason },
    schema: orderSchema,
  });
}
