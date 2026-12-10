import { z } from "zod";

// The proposal agreed with the API (`add-order-proposal`).
const lineSchema = z.object({
  sourceLines: z.array(z.number().int()),
  texts: z.array(z.string()),
  excerpts: z.array(z.string()),
  product: z
    .object({
      code: z.string(),
      description: z.string(),
      unit: z.string(),
      // The ERP's price; the document's price never reaches the screen.
      priceCents: z.number().int().nonnegative(),
      active: z.boolean(),
    })
    .nullable(),
  quantity: z.number().int().nullable(),
  unit: z.string().nullable(),
  review: z
    .enum([
      "NO_MATCH",
      "INACTIVE_PRODUCT",
      "DIFFERENT_UNIT",
      "ROLL_NOT_CLOSED",
      "QUANTITY_INVALID",
    ])
    .nullable(),
  sumToConfirm: z.boolean(),
  alerts: z.array(z.enum(["INACTIVE_PRODUCT", "PRICE_DIFFERS"])),
});

const customerSchema = z.union([
  z.object({
    code: z.string(),
    name: z.string(),
    status: z.string(),
    outsidePortfolio: z.literal(false),
  }),
  z.object({ name: z.string(), outsidePortfolio: z.literal(true) }),
]);

export const orderProposalSchema = z.object({
  documentId: z.string(),
  status: z.enum(["EXTRACTING", "READY", "FAILED", "CONFIRMED"]),
  document: z.object({
    originalName: z.string(),
    uploadedAt: z.string(),
    uploadedBy: z.object({ name: z.string(), role: z.string() }),
  }),
  customer: customerSchema.nullable(),
  lines: z.array(lineSchema),
  alerts: z.array(
    z.enum([
      "CUSTOMER_NOT_ACTIVE",
      "ABOVE_AVAILABLE_CREDIT",
      "OVERDUE_RECEIVABLES",
      "TOO_MANY_ITEMS",
    ]),
  ),
  observations: z.array(
    z.object({ text: z.string(), fromDocument: z.boolean() }),
  ),
  totalCents: z.number().int().nonnegative(),
  orderId: z.string().nullable(),
});

export type OrderProposal = z.infer<typeof orderProposalSchema>;
export type ProposalLine = OrderProposal["lines"][number];

// One decision per line, in order: no customer and no price.
export type LineDecision =
  | { action: "keep" }
  | { action: "remove" }
  | { action: "set"; productCode: string; quantity: number };
