import type { ApiClient } from "@/shared/lib/api/create-client";

import { orderPageSchema } from "../types/my-orders";
import type { OrderFilters } from "../types/my-orders";

export const MY_ORDERS_PATH = "api/v1/orders";

// The API answers only the signed-in person's orders; the portal adds no owner.
export function listMyOrders(
  client: ApiClient,
  { customer, status, page }: OrderFilters,
  signal?: AbortSignal,
) {
  return client.request(MY_ORDERS_PATH, {
    schema: orderPageSchema,
    params: { customer, status, page },
    signal,
  });
}
