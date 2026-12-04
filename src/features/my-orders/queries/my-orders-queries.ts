import { queryOptions } from "@tanstack/react-query";

import type { ApiClient } from "@/shared/lib/api/create-client";
import { ApiError } from "@/shared/lib/api/errors";

import { getMyOrder } from "../api/get-my-order";
import { listMyOrders } from "../api/list-my-orders";
import type { OrderFilters } from "../types/my-orders";

// Every input of the request is in the key, so a filter never shows the rows
// of another one.
export function myOrdersQueryOptions(client: ApiClient, filters: OrderFilters) {
  const { customer, status, page } = filters;

  return queryOptions({
    queryKey: ["my-orders", "list", { customer, status, page }],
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
