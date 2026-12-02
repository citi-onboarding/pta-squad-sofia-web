import { useQuery } from "@tanstack/react-query";

import type { ApiClient } from "@/shared/lib/api/create-client";

import { lastSyncQueryOptions } from "./last-sync-query";

export function useLastSync(client: ApiClient): string | null | undefined {
  const { data, isError, errorUpdateCount } = useQuery(
    lastSyncQueryOptions(client),
  );
  const isRetryingFirstTime = data === undefined && errorUpdateCount > 0;

  if (isError || isRetryingFirstTime) {
    return null;
  }

  return data;
}
