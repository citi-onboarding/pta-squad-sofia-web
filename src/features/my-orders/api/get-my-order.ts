import type { ApiClient } from "@/shared/lib/api/create-client";

import { orderDetailSchema } from "../types/my-orders";

import { MY_ORDERS_PATH } from "./list-my-orders";

// Another person's order is a 404 from the API, the same as a missing one.
export function getMyOrder(
  client: ApiClient,
  id: string,
  signal?: AbortSignal,
) {
  return client.request(`${MY_ORDERS_PATH}/${encodeURIComponent(id)}`, {
    schema: orderDetailSchema,
    signal,
  });
}
