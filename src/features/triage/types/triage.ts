import { z } from "zod";

const customerSchema = z.object({
  code: z.string(),
  name: z.string(),
  outsidePortfolio: z.boolean(),
});

// The result agreed with the API (`add-document-triage-agent`).
export const triageResultSchema = z.object({
  documentId: z.string(),
  runId: z.string(),
  documentType: z.enum(["ORDER", "CONTRACT", "OTHER"]),
  reason: z.string(),
  customer: customerSchema.nullable(),
  candidates: z.array(customerSchema),
  observations: z.array(
    z.object({ text: z.string(), fromDocument: z.boolean() }),
  ),
  steps: z.array(
    z.object({ tool: z.string(), summary: z.string(), refused: z.boolean() }),
  ),
  costUsd: z.number(),
});

export type TriageResult = z.infer<typeof triageResultSchema>;

export const triageFailureSchema = z.object({
  detail: z.string(),
  runStatus: z.string().optional(),
});
