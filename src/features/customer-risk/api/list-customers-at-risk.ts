import type { ApiClient } from "@/shared/lib/api/create-client";

import { customersAtRiskSchema } from "../types/customer-risk";

export const RISK_CUSTOMERS_PATH = "api/v1/risk/customers";

// The API answers only the seller's portfolio; a manager gets every one.
export function listCustomersAtRisk(client: ApiClient, signal?: AbortSignal) {
  return client.request(RISK_CUSTOMERS_PATH, {
    schema: customersAtRiskSchema,
    signal,
  });
}
