import { z } from "zod";

// Mirrors the answer of POST /api/v1/orders/:id/submit, /retry, and /edit.
export const submissionResultSchema = z.object({
  orderId: z.string(),
  status: z.string(),
  erpOrderNumber: z.number().int().nullable(),
  erpTotalCents: z.number().int().nullable(),
  credit: z
    .object({
      availableCreditCents: z.number().int(),
      totalCents: z.number().int(),
      excessCents: z.number().int(),
    })
    .nullable(),
  reason: z.string().nullable(),
  message: z.string().nullable(),
});

export type SubmissionResult = z.infer<typeof submissionResultSchema>;

// The 409 the API sends when an item's price changed before sending.
export const priceChangedSchema = z.object({
  code: z.literal("PRICE_CHANGED"),
  contentVersion: z.number().int(),
  totalCents: z.number().int(),
  items: z.array(
    z.object({
      productCode: z.string(),
      oldUnitPriceCents: z.number().int(),
      newUnitPriceCents: z.number().int(),
    }),
  ),
});

export type PriceChange = z.infer<typeof priceChangedSchema>;

export const problemSchema = z.object({ detail: z.string() });
