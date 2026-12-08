import { z } from "zod";

import type { ApiClient } from "@/shared/lib/api/create-client";

const blockedOrdersSummarySchema = z.strictObject({
  count: z.int().nonnegative(),
  totalCents: z.int(),
  bySeller: z.array(
    z.strictObject({
      sellerName: z.string(),
      count: z.int().nonnegative(),
      totalCents: z.int(),
    }),
  ),
  generatedAt: z.iso.datetime(),
});

export type BlockedOrdersSummary = z.infer<typeof blockedOrdersSummarySchema>;

export function getBlockedSummary(client: ApiClient, signal?: AbortSignal) {
  return client.request("api/v1/orders/blocked-summary", {
    schema: blockedOrdersSummarySchema,
    signal,
  });
}
