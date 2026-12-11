import type { ApiClient } from "@/shared/lib/api/create-client";

import { orderPageSchema } from "../types/my-orders";
import type { OrderFilters } from "../types/my-orders";

export const MY_ORDERS_PATH = "api/v1/orders";

// What the request carries. The seller and the period only narrow the "all"
// view; the portal never adds an owner of its own (RN-08).
export function listParams({
  customer,
  status,
  page,
  scope,
  sellerId,
  from,
  to,
}: OrderFilters) {
  const all = scope === "all";

  return {
    customer,
    status,
    page,
    scope,
    sellerId: all ? sellerId : undefined,
    from: all ? from : undefined,
    to: all ? to : undefined,
  };
}

export function listMyOrders(
  client: ApiClient,
  filters: OrderFilters,
  signal?: AbortSignal,
) {
  return client.request(MY_ORDERS_PATH, {
    schema: orderPageSchema,
    params: listParams(filters),
    signal,
  });
}
