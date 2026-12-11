import { queryOptions } from "@tanstack/react-query";

import type { ApiClient } from "@/shared/lib/api/create-client";
import { ApiError } from "@/shared/lib/api/errors";

import { getCustomer } from "../api/get-customer";
import { listCustomers } from "../api/list-customers";
import { searchCustomers } from "../api/search-customers";

export const MIN_SEARCH_LENGTH = 2;

export function customerSearchQueryOptions(client: ApiClient, text: string) {
  return queryOptions({
    queryKey: ["customers", "search", text],
    queryFn: ({ signal }) => searchCustomers(client, text, signal),
    enabled: text.trim().length >= MIN_SEARCH_LENGTH,
    // A failed search shows "Tentar de novo" at once instead of retrying silently.
    retry: false,
  });
}

export function customerListQueryOptions(client: ApiClient) {
  return queryOptions({
    queryKey: ["customers", "list"],
    queryFn: ({ signal }) => listCustomers(client, signal),
    // A failed list shows "Tentar de novo" at once instead of retrying silently.
    retry: false,
  });
}

export function customerQueryOptions(client: ApiClient, code: string) {
  return queryOptions({
    queryKey: ["customers", code],
    queryFn: ({ signal }) => getCustomer(client, code, signal),
    // A 404 (another portfolio, unknown, or removed) will not change on retry.
    retry: (failureCount, error) =>
      !(error instanceof ApiError && error.status === 404) && failureCount < 1,
  });
}
