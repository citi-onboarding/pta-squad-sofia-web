import type { ApiClient } from "@/shared/lib/api/create-client";

import { recordedContactSchema } from "../types/customer-risk";

import { RISK_CUSTOMERS_PATH } from "./list-customers-at-risk";

// RN-28: the API records the time and the signed-in user.
export function recordContact(client: ApiClient, customerCode: string) {
  return client.request(
    `${RISK_CUSTOMERS_PATH}/${encodeURIComponent(customerCode)}/contacts`,
    { method: "POST", schema: recordedContactSchema },
  );
}
