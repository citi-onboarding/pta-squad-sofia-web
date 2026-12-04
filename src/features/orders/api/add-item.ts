import type { ApiClient } from "@/shared/lib/api/create-client";

import { orderSchema } from "../types/order";

import { orderPath } from "./create-order";

export type AddItemInput = {
  productCode: string;
  quantity: number;
  expectedVersion: number;
};

// Never a price: the API takes the list price at this moment (RN-04).
export function addItem(client: ApiClient, id: string, input: AddItemInput) {
  const { productCode, quantity, expectedVersion } = input;
  return client.request(`${orderPath(id)}/items`, {
    method: "POST",
    body: { productCode, quantity, expectedVersion },
    schema: orderSchema,
  });
}
