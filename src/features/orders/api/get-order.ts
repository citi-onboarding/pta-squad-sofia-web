import type { ApiClient } from "@/shared/lib/api/create-client";

import { orderSchema } from "../types/order";

import { orderPath } from "./create-order";

export function getOrder(client: ApiClient, id: string, signal?: AbortSignal) {
  return client.request(orderPath(id), { schema: orderSchema, signal });
}
