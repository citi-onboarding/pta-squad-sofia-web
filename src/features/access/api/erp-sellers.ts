import type { ApiClient } from "@/shared/lib/api/create-client";

import { erpSellerListSchema } from "../types/erp-seller";

export async function listErpSellers(client: ApiClient, signal?: AbortSignal) {
  const { sellers } = await client.request("api/v1/admin/erp-sellers", {
    schema: erpSellerListSchema,
    signal,
  });
  return sellers;
}
