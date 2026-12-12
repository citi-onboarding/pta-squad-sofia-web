import { z } from "zod";

// Mirrors the S2-09 API (add-my-orders-and-invoicing). Only the fields these
// screens show; fields other tasks add are ignored.
const cents = z.number().int();

// S3-15: the owner of an order.
export const sellerSchema = z.object({ id: z.uuid(), name: z.string() });

export const orderSellersSchema = z.object({ sellers: z.array(sellerSchema) });

export type Seller = z.infer<typeof sellerSchema>;

export const listedOrderSchema = z.object({
  id: z.uuid(),
  customer: z.object({ code: z.string(), legalName: z.string() }),
  // Absolute (with Z): shown as the day in Recife.
  createdAt: z.string(),
  totalCents: cents,
  status: z.string(),
  erpOrderNumber: z.number().int().nullable(),
  seller: sellerSchema,
});

export const orderPageSchema = z.object({
  items: z.array(listedOrderSchema),
  page: z.number().int().min(1),
  pageSize: z.number().int().min(1),
  total: z.number().int().min(0),
});

export type ListedOrder = z.infer<typeof listedOrderSchema>;
export type OrderPage = z.infer<typeof orderPageSchema>;

// "all": every seller (manager and finance); "mine": one's own. Absent, the
// API decides by the role (RN-08): the portal never filters a portfolio itself.
export type OrderScope = "all" | "mine";

// What the list asks for; an absent filter lists every customer or status.
// The seller and the period (YYYY-MM-DD) count only in the "all" view.
export type OrderFilters = {
  customer?: string;
  status?: string;
  page: number;
  scope?: OrderScope;
  sellerId?: string;
  from?: string;
  to?: string;
};

// Who looks at the screen: the app layer gives it from the session.
export type OrderViewer = { userId: string; role: string };

// The detail of one order (GET /api/v1/orders/:id): the S2-06 fields this
// panel shows plus what the ERP did (S2-09). Not strict: S2-07 and S2-08 may
// add fields.
export const orderDetailSchema = z.object({
  id: z.uuid(),
  status: z.string(),
  seller: sellerSchema,
  customer: z.object({ code: z.string(), legalName: z.string() }),
  items: z.array(
    z.object({
      productCode: z.string(),
      description: z.string(),
      unit: z.string(),
      unitPriceCents: cents,
      quantity: z.number().int(),
      subtotalCents: cents,
    }),
  ),
  totalCents: cents,
  createdAt: z.string(),
  erpOrderNumber: z.number().int().nullable(),
  erpTotalCents: cents.nullable(),
  erpTotalDifferenceCents: cents.nullable(),
  history: z.array(
    z.object({
      fromStatus: z.string().nullable(),
      toStatus: z.string(),
      // Absolute (with Z): shown as the day and time in Recife.
      at: z.string(),
      // No actor: the ERP job did it.
      actorName: z.string().nullable(),
      reason: z.string().nullable(),
    }),
  ),
  receivables: z.array(
    z.object({
      number: z.number().int(),
      installment: z.string(),
      amountCents: cents,
      // A calendar day (YYYY-MM-DD).
      dueOn: z.string(),
      status: z.string(),
    }),
  ),
});

export type OrderDetail = z.infer<typeof orderDetailSchema>;
