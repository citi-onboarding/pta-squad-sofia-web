import { queryOptions } from "@tanstack/react-query";

import type { ApiClient } from "@/shared/lib/api/create-client";

import { listAuditEvents } from "../api/audit-events";
import { listErpSellers } from "../api/erp-sellers";
import { listUsers } from "../api/users";

export const USERS_KEY = ["access", "users"] as const;
export const ERP_SELLERS_KEY = ["access", "erp-sellers"] as const;
export const AUDIT_EVENTS_KEY = ["access", "audit-events"] as const;

// None of the three requests has an input, so no key has one.
export function usersQueryOptions(client: ApiClient) {
  return queryOptions({
    queryKey: USERS_KEY,
    queryFn: ({ signal }) => listUsers(client, signal),
    retry: false,
  });
}

export function erpSellersQueryOptions(client: ApiClient) {
  return queryOptions({
    queryKey: ERP_SELLERS_KEY,
    queryFn: ({ signal }) => listErpSellers(client, signal),
    retry: false,
  });
}

export function auditEventsQueryOptions(client: ApiClient) {
  return queryOptions({
    queryKey: AUDIT_EVENTS_KEY,
    queryFn: ({ signal }) => listAuditEvents(client, signal),
    retry: false,
    // The page is read to see what just happened.
    staleTime: 0,
  });
}
