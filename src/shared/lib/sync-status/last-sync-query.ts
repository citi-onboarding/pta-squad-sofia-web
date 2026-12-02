import { queryOptions } from "@tanstack/react-query";

import type { ApiClient } from "@/shared/lib/api/create-client";
import { ApiContractError, ApiError } from "@/shared/lib/api/errors";
import { reportError } from "@/shared/lib/report-error";

import { getLastSync } from "./get-last-sync";

export const LAST_SYNC_QUERY_KEY = ["last-sync"] as const;

const STALE_TIME_MS = 5 * 60_000;

function reportLastSyncFailure(error: unknown) {
  const type = error instanceof Error ? error.name : "UnknownError";
  const status =
    error instanceof ApiError || error instanceof ApiContractError
      ? error.status
      : undefined;

  // The API client's errors carry text written by the API. Report only ours.
  void reportError(new Error("Last synchronization time is unavailable."), {
    type,
    status,
  });
}

export function lastSyncQueryOptions(client: ApiClient) {
  return queryOptions({
    queryKey: LAST_SYNC_QUERY_KEY,
    queryFn: async ({ signal }) => {
      try {
        return await getLastSync(client, signal);
      } catch (error) {
        if (!signal.aborted) {
          reportLastSyncFailure(error);
        }

        throw error;
      }
    },
    networkMode: "always",
    retry: false,
    staleTime: STALE_TIME_MS,
    refetchOnWindowFocus: "always",
  });
}
