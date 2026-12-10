import type { ApiClient } from "@/shared/lib/api/create-client";

import { customerListSchema } from "../types/customer";

import { CUSTOMERS_PATH } from "./search-customers";

// GET /api/v1/customers without q: up to 50 customers by name, and the total.
export function listCustomers(client: ApiClient, signal?: AbortSignal) {
  return client.request(CUSTOMERS_PATH, { schema: customerListSchema, signal });
}
