import type { ApiClient } from "@/shared/lib/api/create-client";

import { documentMetadataSchema } from "../types/document";

import { documentPath } from "./upload-document";

export function getDocument(
  client: ApiClient,
  id: string,
  signal?: AbortSignal,
) {
  return client.request(documentPath(id), {
    schema: documentMetadataSchema,
    signal,
  });
}
