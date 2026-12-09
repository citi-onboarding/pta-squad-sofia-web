import type { ApiClient } from "@/shared/lib/api/create-client";

import { documentMetadataSchema } from "../types/document";

export const DOCUMENTS_PATH = "api/v1/documents";
// Transfer plus the synchronous read, which includes OCR.
export const UPLOAD_TIMEOUT_MS = 90_000;

export function uploadDocument(
  client: ApiClient,
  file: File,
  signal?: AbortSignal,
) {
  const body = new FormData();
  // The name is passed on its own so every runtime sends it.
  body.append("file", file, file.name);
  return client.request(DOCUMENTS_PATH, {
    method: "POST",
    body,
    schema: documentMetadataSchema,
    signal,
    timeoutMs: UPLOAD_TIMEOUT_MS,
  });
}

export function documentPath(id: string) {
  return `${DOCUMENTS_PATH}/${encodeURIComponent(id)}`;
}
