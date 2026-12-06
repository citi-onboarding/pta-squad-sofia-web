import { z } from "zod";

// Mirrors the API change add-finance-approval. Only the fields the screens
// show; fields the API adds later are ignored.
const cents = z.number().int();
const instant = z.string();

// The deadline is not here: the page reloads the order, whose `approval`
// brings it.
export const forwardResultSchema = z.object({
  orderId: z.string(),
  status: z.string(),
});

export const queueEntrySchema = z.object({
  orderId: z.string(),
  customer: z.object({ code: z.string(), legalName: z.string() }),
  seller: z.object({ name: z.string() }),
  totalCents: cents,
  availableCreditCents: cents,
  excessCents: cents,
  justification: z.string(),
  forwardedAt: instant,
  decisionDueAt: instant,
  overdue: z.boolean(),
  // Why the order came back to the queue, written by S2-07.
  returnReason: z.string().nullable(),
});

export const queueSchema = z.object({ items: z.array(queueEntrySchema) });

export const approveResultSchema = z.object({
  orderId: z.string(),
  approvedAmountCents: cents,
  validUntil: instant,
  // The S2-07 send that runs right after the approval; null while it is not
  // wired in the API.
  submission: z
    .object({
      status: z.string(),
      erpOrderNumber: z.number().int().nullable(),
      reason: z.string().nullable(),
    })
    .nullable(),
});

export const decisionResultSchema = z.object({
  orderId: z.string(),
  status: z.string(),
});

// The `approval` field of GET /api/v1/orders/:id; `decision` is null while
// finance has not decided.
export const orderApprovalSchema = z
  .object({
    decision: z.enum(["APPROVED", "REFUSED"]).nullable(),
    validUntil: instant.nullable(),
    decisionDueAt: instant.nullable(),
    decisionReason: z.string().nullable(),
  })
  .nullable();

export type QueueEntry = z.infer<typeof queueEntrySchema>;
export type ApproveResult = z.infer<typeof approveResultSchema>;
export type ForwardResult = z.infer<typeof forwardResultSchema>;
export type OrderApproval = z.infer<typeof orderApprovalSchema>;
