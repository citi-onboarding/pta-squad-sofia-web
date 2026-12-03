import type { ApiClient } from "@/shared/lib/api/create-client";

import { orderSchema } from "../types/order";

export const ORDERS_PATH = "api/v1/orders";

export function orderPath(id: string) {
  return `${ORDERS_PATH}/${encodeURIComponent(id)}`;
}

export function itemPath(id: string, productCode: string) {
  return `${orderPath(id)}/items/${encodeURIComponent(productCode)}`;
}

// Only the customer: the API sets the seller, status, version, and total.
export function createOrder(client: ApiClient, customerCode: string) {
  return client.request(ORDERS_PATH, {
    method: "POST",
    body: { customerCode },
    schema: orderSchema,
  });
}
