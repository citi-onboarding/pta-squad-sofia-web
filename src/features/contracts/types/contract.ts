import { z } from "zod";

// Mirrors the S3-03 API (add-contract-deadlines, contractListItemSchema).
// Not strict: S3-06 and US-022 may add fields.
const calendarDate = z.iso.date();

export const contractSchema = z.object({
  id: z.uuid(),
  number: z.string(),
  customerCode: z.string(),
  customerName: z.string().nullable(),
  // The current term, after any automatic renewal.
  startDate: calendarDate,
  endDate: calendarDate,
  noticeDays: z.number().int().positive(),
  noticeDeadline: calendarDate,
  autoRenewal: z.boolean(),
  renewedTimes: z.number().int().nonnegative(),
  // Any code: one the portal does not know is shown neutral, not refused.
  situation: z.object({ code: z.string(), label: z.string() }),
  amendments: z.array(
    z.object({
      number: z.number().int().positive(),
      signedAt: calendarDate.nullable(),
    }),
  ),
  paymentTerms: z.string().nullable(),
  minMonthlyVolumeCents: z.number().int().nonnegative().nullable(),
});

export const contractListSchema = z.object({
  items: z.array(contractSchema),
});

export type Contract = z.infer<typeof contractSchema>;
export type Amendment = Contract["amendments"][number];
