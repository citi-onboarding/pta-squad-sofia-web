import { queryOptions } from "@tanstack/react-query";

import type { ApiClient } from "@/shared/lib/api/create-client";
import { ApiError } from "@/shared/lib/api/errors";

import { getOrder } from "../api/get-order";
import { searchProducts } from "../api/search-products";

export const MIN_SEARCH_LENGTH = 2;

export function orderQueryKey(id: string) {
  return ["orders", id] as const;
}

export function orderQueryOptions(client: ApiClient, id: string) {
  return queryOptions({
    queryKey: orderQueryKey(id),
    queryFn: ({ signal }) => getOrder(client, id, signal),
    // A 404 (unknown, or another person's order) will not change on retry.
    retry: (failureCount, error) =>
      !(error instanceof ApiError && error.status === 404) && failureCount < 1,
  });
}

export function productSearchQueryOptions(client: ApiClient, text: string) {
  return queryOptions({
    queryKey: ["products", "search", text],
    queryFn: ({ signal }) => searchProducts(client, text, signal),
    enabled: text.trim().length >= MIN_SEARCH_LENGTH,
    // A failed search shows "Tentar de novo" at once instead of retrying silently.
    retry: false,
  });
}
