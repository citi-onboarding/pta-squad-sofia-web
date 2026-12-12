import { queryOptions } from "@tanstack/react-query";

import type { ApiClient } from "@/shared/lib/api/create-client";

import { listCustomersAtRisk } from "../api/list-customers-at-risk";
import type { CustomerAtRisk, RiskFilters } from "../types/customer-risk";

export const CUSTOMERS_AT_RISK_KEY = ["customer-risk", "list"] as const;

export function customersAtRiskQueryOptions(client: ApiClient) {
  return queryOptions({
    queryKey: CUSTOMERS_AT_RISK_KEY,
    queryFn: ({ signal }) => listCustomersAtRisk(client, signal),
    // A failed list shows "Tentar de novo" at once instead of retrying silently.
    retry: false,
  });
}

// The list is small (one weekly run), so the screen filters it here.
export function filterCustomersAtRisk(
  items: readonly CustomerAtRisk[],
  { seller, segment, needsContact }: RiskFilters,
): CustomerAtRisk[] {
  return items.filter(
    (item) =>
      (seller === undefined || item.sellerCode === seller) &&
      (segment === undefined || item.segment === segment) &&
      (!needsContact || item.needsContact),
  );
}

// The API already ranks by priority (HIGH first); this keeps that order.
export function topHighRisk(
  items: readonly CustomerAtRisk[],
  limit: number,
): CustomerAtRisk[] {
  return items.filter((item) => item.band === "HIGH").slice(0, limit);
}
