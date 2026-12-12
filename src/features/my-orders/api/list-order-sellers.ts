import type { ApiClient } from "@/shared/lib/api/create-client";

import { orderSellersSchema } from "../types/my-orders";

import { MY_ORDERS_PATH } from "./list-my-orders";

// Only the manager and finance may ask (S3-15).
export async function listOrderSellers(
  client: ApiClient,
  signal?: AbortSignal,
) {
  const { sellers } = await client.request(`${MY_ORDERS_PATH}/sellers`, {
    schema: orderSellersSchema,
    signal,
  });
  return sellers;
}
