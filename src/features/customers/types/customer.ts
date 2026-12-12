import { z } from "zod";

// The signed-in role, handed in by the app layer (features do not read the session).
export type ViewerRole = "SELLER" | "SALES_MANAGER" | "FINANCE" | "ADMIN";

// Mirrors GET /api/v1/customers and GET /api/v1/customers/:code (API S2-05).
const cents = z.number().int();
const calendarDate = z.iso.date();

export const customerSummarySchema = z.object({
  code: z.string(),
  legalName: z.string(),
  cnpj: z.string(),
  city: z.string(),
  state: z.string(),
  status: z.string(),
});

export const customerSearchSchema = z.object({
  items: z.array(customerSummarySchema),
});

// Without `q`: the first customers by name and how many the user can see.
export const customerListSchema = z.object({
  items: z.array(customerSummarySchema),
  total: z.number().int().nonnegative(),
});

// Only the fields the profile shows; fields the API adds later are ignored.
export const customerProfileSchema = z.object({
  customer: customerSummarySchema.extend({ segment: z.string() }),
  seller: z.object({ code: z.string(), name: z.string().nullable() }),
  credit: z.object({
    creditLimitCents: cents,
    unpaidReceivablesCents: cents,
    sentOrdersWithoutReceivablesCents: cents,
    approvedOrSendingOrdersCents: cents,
    availableCreditCents: cents,
  }),
  // Information only, already inside the unpaid amount (PM decision, 2026-12-02).
  overdueReceivablesCents: cents.nonnegative(),
  overdueReceivables: z.array(
    z.object({
      number: z.number().int(),
      installment: z.string(),
      amountCents: cents,
      dueOn: calendarDate,
      source: z.enum(["ERP", "SPREADSHEET"]),
      daysOverdue: z.number().int().positive(),
    }),
  ),
  // Spreadsheet receivables that are not overdue (PM decision, 2026-12-02).
  spreadsheetReceivables: z.array(
    z.object({
      number: z.number().int(),
      installment: z.string(),
      amountCents: cents,
      dueOn: calendarDate,
      status: z.string(),
    }),
  ),
  spreadsheetExportedOn: calendarDate.nullable(),
  // S3-07: the churn band of the latest weekly run; absent from an older API.
  risk: z
    .object({
      band: z.enum(["HIGH", "MEDIUM"]),
      reasons: z.array(z.object({ code: z.string(), text: z.string() })),
      highSince: calendarDate.nullable(),
      calculatedAt: z.iso.datetime({ offset: true }).nullable(),
    })
    .nullable()
    .optional(),
  // S3-13: the last on-demand read of this customer from the ERP, and the
  // time of the data in the profile; absent from an older API.
  refreshedAt: z.iso.datetime({ offset: true }).nullable().optional(),
  dataAsOf: z.iso.datetime({ offset: true }).optional(),
});

export type CustomerSummary = z.infer<typeof customerSummarySchema>;
export type CustomerProfile = z.infer<typeof customerProfileSchema>;
export type OverdueReceivable = CustomerProfile["overdueReceivables"][number];
export type SpreadsheetReceivable =
  CustomerProfile["spreadsheetReceivables"][number];
