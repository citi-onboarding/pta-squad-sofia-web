import { queryOptions } from "@tanstack/react-query";

import type { ApiClient } from "@/shared/lib/api/create-client";
import { ApiError } from "@/shared/lib/api/errors";

import { getMyOrder } from "../api/get-my-order";
import { listMyOrders, listParams } from "../api/list-my-orders";
import { listOrderSellers } from "../api/list-order-sellers";
import type { OrderFilters } from "../types/my-orders";

// Every input of the request is in the key, so a filter never shows the rows
// of another one.
export function myOrdersQueryOptions(client: ApiClient, filters: OrderFilters) {
  return queryOptions({
    queryKey: ["my-orders", "list", listParams(filters)],
    queryFn: ({ signal }) => listMyOrders(client, filters, signal),
    // A failed list shows "Tentar de novo" at once instead of retrying silently.
    retry: false,
  });
}

export function myOrderQueryOptions(client: ApiClient, id: string) {
  return queryOptions({
    queryKey: ["my-orders", id],
    queryFn: ({ signal }) => getMyOrder(client, id, signal),
    // A missing order stays missing; anything else is tried once more.
    retry: (failures, error) =>
      !(error instanceof ApiError && error.status === 404) && failures < 1,
  });
}

export function orderSellersQueryOptions(client: ApiClient) {
  return queryOptions({
    queryKey: ["my-orders", "sellers"],
    queryFn: ({ signal }) => listOrderSellers(client, signal),
  });
}
