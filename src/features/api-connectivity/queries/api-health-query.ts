import { queryOptions } from "@tanstack/react-query";

import type { ApiClient } from "@/shared/lib/api/create-client";

import { getApiHealth } from "../api/get-api-health";

export function apiHealthQueryOptions(client: ApiClient) {
  return queryOptions({
    queryKey: ["api-health"],
    queryFn: () => getApiHealth(client),
    retry: false,
  });
}
