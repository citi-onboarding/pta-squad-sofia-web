import { z } from "zod";

// Mirrors the order and product responses of the API (S2-06). Only the fields
// this screen shows; fields later tasks add (S2-07, S2-08, S2-09) are ignored.
const cents = z.number().int();

export const orderItemSchema = z.object({
  productCode: z.string(),
  description: z.string(),
  // The ERP sale unit, shown as it comes (RN-06).
  unit: z.string(),
  unitPriceCents: cents,
  quantity: z.number().int().min(1).max(9999),
  subtotalCents: cents,
});

export const orderSchema = z.object({
  id: z.uuid(),
  status: z.string(),
  contentVersion: z.number().int().positive(),
  // S3-15: the owner, for a read-only editor. Optional while older answers
  // (and simulated ones) still lack it.
  seller: z.object({ id: z.uuid(), name: z.string() }).optional(),
  customer: z.object({
    code: z.string(),
    legalName: z.string(),
    status: z.string(),
  }),
  items: z.array(orderItemSchema).max(50),
  totalCents: cents,
  // The API's available credit, unchanged (RN-01); it can be negative.
  availableCents: cents,
  // S2-08: null until the order is forwarded to finance.
  approval: z
    .object({
      decision: z.enum(["APPROVED", "REFUSED"]).nullable(),
      validUntil: z.string().nullable(),
      decisionDueAt: z.string().nullable(),
      decisionReason: z.string().nullable(),
    })
    .nullable()
    .optional(),
});

export const productSchema = z.object({
  code: z.string(),
  description: z.string(),
  unit: z.string(),
  listPriceCents: cents,
});

export const productSearchSchema = z.object({
  items: z.array(productSchema),
});

export type Order = z.infer<typeof orderSchema>;
export type OrderItem = z.infer<typeof orderItemSchema>;
export type Product = z.infer<typeof productSchema>;

export const DRAFT = "DRAFT";
export const MAX_QUANTITY = 9999;
export const QUANTITY_MESSAGE = "Informe um número inteiro de 1 a 9999";

// RN-06: a whole number from 1 to 9999, or null.
export function parseQuantity(text: string): number | null {
  const value = text.trim();
  if (!/^\d+$/.test(value)) return null;
  const quantity = Number(value);
  return quantity >= 1 && quantity <= MAX_QUANTITY ? quantity : null;
}

// Task owner, 2026-12-03: only with at least one item; the excess is the total
// minus the available credit, even when that credit is negative.
export function limitExcess({
  items,
  totalCents,
  availableCents,
}: Pick<Order, "items" | "totalCents" | "availableCents">) {
  return items.length > 0 && totalCents > availableCents
    ? totalCents - availableCents
    : null;
}
