import { queryOptions } from "@tanstack/react-query";

import type { ApiClient } from "@/shared/lib/api/create-client";
import { ApiError } from "@/shared/lib/api/errors";

import { isTemporaryReadingFailure } from "../api/document-errors";
import { getDocument } from "../api/get-document";
import { getDocumentFile } from "../api/get-document-file";
import { getDocumentQuota } from "../api/get-document-quota";
import { uploadDocument } from "../api/upload-document";

// Long enough for the OCR of someone else's document to free up.
export const READING_RETRY_DELAY_MS = 3_000;

// Keyed by the session user, so another session never reuses the data.
export function documentQueryKeys(userId: string) {
  return {
    all: ["documents", userId] as const,
    quota: ["documents", userId, "quota"] as const,
    metadata: (id: string) => ["documents", userId, "metadata", id] as const,
    original: (id: string) => ["documents", userId, "original", id] as const,
  };
}

// A 404 (missing, or another seller's document) will not change on retry.
function retryUnlessNotFound(failureCount: number, error: unknown) {
  return (
    !(error instanceof ApiError && error.status === 404) && failureCount < 1
  );
}

export function quotaQueryOptions(client: ApiClient, userId: string) {
  return queryOptions({
    queryKey: documentQueryKeys(userId).quota,
    queryFn: ({ signal }) => getDocumentQuota(client, signal),
  });
}

export function documentQueryOptions(
  client: ApiClient,
  userId: string,
  id: string,
) {
  return queryOptions({
    queryKey: documentQueryKeys(userId).metadata(id),
    queryFn: ({ signal }) => getDocument(client, id, signal),
    enabled: id !== "",
    retry: retryUnlessNotFound,
  });
}

export function originalQueryOptions(
  client: ApiClient,
  userId: string,
  id: string,
) {
  return queryOptions({
    queryKey: documentQueryKeys(userId).original(id),
    queryFn: ({ signal }) => getDocumentFile(client, id, signal),
    retry: retryUnlessNotFound,
    // The bytes of a document never change.
    staleTime: Infinity,
  });
}

export function uploadMutationOptions(client: ApiClient) {
  return {
    mutationFn: (file: File) => uploadDocument(client, file),
    // One more try, only when nothing was kept and a resend costs no quota.
    retry: (failureCount: number, error: unknown) =>
      failureCount < 1 && isTemporaryReadingFailure(error),
    retryDelay: READING_RETRY_DELAY_MS,
  };
}
