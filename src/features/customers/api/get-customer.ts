import type { ApiClient } from "@/shared/lib/api/create-client";

import { customerProfileSchema } from "../types/customer";

import { CUSTOMERS_PATH } from "./search-customers";

export function getCustomer(
  client: ApiClient,
  code: string,
  signal?: AbortSignal,
) {
  return client.request(`${CUSTOMERS_PATH}/${encodeURIComponent(code)}`, {
    schema: customerProfileSchema,
    signal,
  });
}
