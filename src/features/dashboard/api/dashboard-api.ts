import { z } from "zod";

import type { ApiClient } from "@/shared/lib/api/create-client";

// The S3-04 API contract. Money is integer cents (RN-13).
const cents = z.int();
const weekSchema = z.strictObject({ start: z.iso.date(), end: z.iso.date() });

export const dashboardWeekSchema = z.strictObject({
  week: weekSchema,
  previousWeek: weekSchema,
  salesCents: cents,
  previousSalesCents: cents,
  changeCents: cents,
  changePercent: z.number().nullable(),
  portalOrders: z.strictObject({ count: z.int(), totalCents: cents }),
  bySeller: z.array(
    z.strictObject({
      sellerCode: z.string(),
      sellerName: z.string().nullable(),
      salesCents: cents,
    }),
  ),
  byState: z.array(z.strictObject({ state: z.string(), salesCents: cents })),
  lastSuccessfulSyncAt: z.iso.datetime().nullable(),
});

export const overdueCustomersSchema = z.strictObject({
  customers: z.array(
    z.strictObject({
      code: z.string(),
      legalName: z.string(),
      state: z.string(),
      sellerCode: z.string(),
      sellerName: z.string().nullable(),
      overdueCents: cents,
      receivableCount: z.int(),
      maxDaysOverdue: z.int(),
    }),
  ),
  sellers: z.array(
    z.strictObject({ code: z.string(), name: z.string().nullable() }),
  ),
});

export const overdueCustomerSchema = z.strictObject({
  customer: z.strictObject({
    code: z.string(),
    legalName: z.string(),
    state: z.string(),
    sellerCode: z.string(),
    sellerName: z.string().nullable(),
  }),
  overdueCents: cents,
  receivables: z.array(
    z.strictObject({
      number: z.int(),
      installment: z.string(),
      amountCents: cents,
      issuedOn: z.iso.date(),
      dueOn: z.iso.date(),
      daysOverdue: z.int(),
      source: z.enum(["ERP", "SPREADSHEET"]),
    }),
  ),
});

export type DashboardWeek = z.infer<typeof dashboardWeekSchema>;
export type OverdueCustomers = z.infer<typeof overdueCustomersSchema>;
export type OverdueCustomerRow = OverdueCustomers["customers"][number];
export type OverdueCustomer = z.infer<typeof overdueCustomerSchema>;
export type OverdueTitle = OverdueCustomer["receivables"][number];

const OVERDUE_PATH = "api/v1/dashboard/overdue-customers";

export function getDashboardWeek(
  client: ApiClient,
  week: string | undefined,
  signal?: AbortSignal,
) {
  return client.request("api/v1/dashboard/week", {
    schema: dashboardWeekSchema,
    params: week ? { week } : {},
    signal,
  });
}

export function getOverdueCustomers(
  client: ApiClient,
  sellerCode: string | undefined,
  signal?: AbortSignal,
) {
  return client.request(OVERDUE_PATH, {
    schema: overdueCustomersSchema,
    params: sellerCode ? { sellerCode } : {},
    signal,
  });
}

export function getOverdueCustomer(
  client: ApiClient,
  code: string,
  signal?: AbortSignal,
) {
  return client.request(`${OVERDUE_PATH}/${encodeURIComponent(code)}`, {
    schema: overdueCustomerSchema,
    signal,
  });
}
