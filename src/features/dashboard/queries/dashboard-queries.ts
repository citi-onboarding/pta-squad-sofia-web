import { keepPreviousData, queryOptions } from "@tanstack/react-query";

import type { ApiClient } from "@/shared/lib/api/create-client";

import {
  getDashboardWeek,
  getOverdueCustomer,
  getOverdueCustomers,
} from "../api/dashboard-api";

const common = {
  networkMode: "always",
  retry: false,
  refetchOnWindowFocus: "always",
} as const;

// Without a week, the API answers the current week in Recife.
export function dashboardWeekQueryOptions(
  client: ApiClient,
  week: string | undefined,
) {
  return queryOptions({
    queryKey: ["dashboard", "week", week ?? "current"] as const,
    queryFn: ({ signal }) => getDashboardWeek(client, week, signal),
    placeholderData: keepPreviousData,
    ...common,
  });
}

export function overdueCustomersQueryOptions(
  client: ApiClient,
  sellerCode: string | undefined,
) {
  return queryOptions({
    queryKey: ["dashboard", "overdue", sellerCode ?? "all"] as const,
    queryFn: ({ signal }) => getOverdueCustomers(client, sellerCode, signal),
    placeholderData: keepPreviousData,
    ...common,
  });
}

export function overdueCustomerQueryOptions(client: ApiClient, code: string) {
  return queryOptions({
    queryKey: ["dashboard", "overdue-customer", code] as const,
    queryFn: ({ signal }) => getOverdueCustomer(client, code, signal),
    ...common,
  });
}
