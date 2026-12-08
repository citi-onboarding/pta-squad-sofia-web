import type { ApiClient } from "@/shared/lib/api/create-client";

import { documentQuotaSchema } from "../types/document";

import { DOCUMENTS_PATH } from "./upload-document";

export function getDocumentQuota(client: ApiClient, signal?: AbortSignal) {
  return client.request(`${DOCUMENTS_PATH}/quota`, {
    schema: documentQuotaSchema,
    signal,
  });
}
