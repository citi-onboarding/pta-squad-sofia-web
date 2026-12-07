import type { ApiClient } from "@/shared/lib/api/create-client";

import { orderSchema } from "../types/order";

import { itemPath } from "./create-order";

// The version goes in the address: a DELETE has no body.
export function removeItem(
  client: ApiClient,
  id: string,
  productCode: string,
  expectedVersion: number,
) {
  return client.request(itemPath(id, productCode), {
    method: "DELETE",
    params: { expectedVersion },
    schema: orderSchema,
  });
}
