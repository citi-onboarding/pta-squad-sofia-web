import type { ApiClient } from "@/shared/lib/api/create-client";

import { productSearchSchema } from "../types/order";

export const PRODUCTS_PATH = "api/v1/products";

export async function searchProducts(
  client: ApiClient,
  text: string,
  signal?: AbortSignal,
) {
  const { items } = await client.request(PRODUCTS_PATH, {
    schema: productSearchSchema,
    params: { q: text },
    signal,
  });

  return items;
}
