import type { ApiClient } from "@/shared/lib/api/create-client";

import { customerSearchSchema } from "../types/customer";

export const CUSTOMERS_PATH = "api/v1/customers";

export async function searchCustomers(
  client: ApiClient,
  text: string,
  signal?: AbortSignal,
) {
  const { items } = await client.request(CUSTOMERS_PATH, {
    schema: customerSearchSchema,
    params: { q: text },
    signal,
  });

  return items;
}
