import { z } from "zod";

export const erpSellerSchema = z.object({
  name: z.string(),
  customerCount: z.int().nonnegative(),
  // The account that already uses this seller.
  user: z.object({ id: z.uuid(), name: z.string() }).nullable(),
});

export const erpSellerListSchema = z.object({
  sellers: z.array(erpSellerSchema),
});

export type ErpSeller = z.infer<typeof erpSellerSchema>;
