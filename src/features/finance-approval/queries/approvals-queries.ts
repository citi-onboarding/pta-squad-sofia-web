import { queryOptions } from "@tanstack/react-query";

import type { ApiClient } from "@/shared/lib/api/create-client";

import { getApprovalQueue } from "../api/get-approval-queue";

export const APPROVALS_KEY = ["approvals"] as const;

export function approvalQueueQueryOptions(client: ApiClient) {
  return queryOptions({
    queryKey: APPROVALS_KEY,
    queryFn: ({ signal }) => getApprovalQueue(client, signal),
    // A failed load shows "Tentar de novo" at once.
    retry: false,
  });
}
