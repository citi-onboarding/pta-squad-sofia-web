import type { ApiClient } from "@/shared/lib/api/create-client";

import { orderSchema } from "../types/order";

import { itemPath } from "./create-order";

export type ChangeItemInput = { quantity: number; expectedVersion: number };

// Never a price: only the quantity changes (RN-04).
export function changeItem(
  client: ApiClient,
  id: string,
  productCode: string,
  input: ChangeItemInput,
) {
  const { quantity, expectedVersion } = input;
  return client.request(itemPath(id, productCode), {
    method: "PATCH",
    body: { quantity, expectedVersion },
    schema: orderSchema,
  });
}
