import { z } from "zod";

// Mirrors GET /api/v1/risk/customers of the API change add-customer-risk
// (S3-07). Not strict: later tasks may add fields.
export const riskBandSchema = z.enum(["HIGH", "MEDIUM"]);

export const customerAtRiskSchema = z.object({
  customerCode: z.string(),
  customerName: z.string(),
  sellerCode: z.string(),
  sellerName: z.string().nullable(),
  segment: z.string(),
  band: riskBandSchema,
  reason: z.string(),
  reasons: z.array(z.object({ code: z.string(), text: z.string() })),
  // A calendar day (YYYY-MM-DD).
  lastPurchaseOn: z.string().nullable(),
  revenue12MonthsCents: z.number().int(),
  highSince: z.string().nullable(),
  // Absolute (with Z): shown as the day in Recife.
  lastContactAt: z.string().nullable(),
  lastContactBy: z.string().nullable(),
  needsContact: z.boolean(),
});

export const customersAtRiskSchema = z.object({
  calculatedAt: z.string().nullable(),
  items: z.array(customerAtRiskSchema),
});

export const recordedContactSchema = z.object({
  customerCode: z.string(),
  contactedAt: z.string(),
});

export type RiskBand = z.infer<typeof riskBandSchema>;
export type CustomerAtRisk = z.infer<typeof customerAtRiskSchema>;
export type CustomersAtRisk = z.infer<typeof customersAtRiskSchema>;

// What the screen filters by; an absent filter keeps everyone.
export type RiskFilters = {
  seller?: string;
  segment?: string;
  needsContact: boolean;
};
