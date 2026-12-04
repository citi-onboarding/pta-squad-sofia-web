import { z } from "zod";

// Mirrors the S2-09 API (add-my-orders-and-invoicing). Only the fields these
// screens show; fields other tasks add are ignored.
const cents = z.number().int();

export const listedOrderSchema = z.object({
  id: z.uuid(),
  customer: z.object({ code: z.string(), legalName: z.string() }),
  // Absolute (with Z): shown as the day in Recife.
  createdAt: z.string(),
  totalCents: cents,
  status: z.string(),
  erpOrderNumber: z.number().int().nullable(),
});

export const orderPageSchema = z.object({
  items: z.array(listedOrderSchema),
  page: z.number().int().min(1),
  pageSize: z.number().int().min(1),
  total: z.number().int().min(0),
});

export type ListedOrder = z.infer<typeof listedOrderSchema>;
export type OrderPage = z.infer<typeof orderPageSchema>;

// What the list asks for; an absent filter lists every customer or status.
export type OrderFilters = {
  customer?: string;
  status?: string;
  page: number;
};
