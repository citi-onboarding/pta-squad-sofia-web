import type { ApiClient } from "@/shared/lib/api/create-client";

import { queueSchema } from "../types/finance-approval";

export const APPROVALS_PATH = "api/v1/approvals";

export async function getApprovalQueue(
  client: ApiClient,
  signal?: AbortSignal,
) {
  const { items } = await client.request(APPROVALS_PATH, {
    schema: queueSchema,
    signal,
  });
  return items;
}
