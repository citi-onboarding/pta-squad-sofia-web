import type { ApiClient } from "@/shared/lib/api/create-client";

import { originalSchema } from "../types/document";

import { documentPath } from "./upload-document";

export function getDocumentFile(
  client: ApiClient,
  id: string,
  signal?: AbortSignal,
) {
  return client.request(`${documentPath(id)}/file`, {
    responseType: "blob",
    schema: originalSchema,
    signal,
  });
}
