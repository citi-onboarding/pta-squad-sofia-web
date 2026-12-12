import type { ApiClient } from "@/shared/lib/api/create-client";

import { customerProfileSchema } from "../types/customer";

import { CUSTOMERS_PATH } from "./search-customers";

// US-003 (S3-13): the API reads the customer from the ERP now and answers the
// recalculated profile. The ERP key never leaves the API.
export function refreshCustomer(client: ApiClient, code: string) {
  return client.request(
    `${CUSTOMERS_PATH}/${encodeURIComponent(code)}/refresh`,
    { method: "POST", schema: customerProfileSchema },
  );
}
