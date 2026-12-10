import { z } from "zod";

// The S3-06 API contract (add-contract-proposal,
// contract-proposal.http-schemas.ts), validated where it enters the portal.
export const proposalStatusSchema = z.enum([
  "EXTRACTING",
  "READY",
  "FAILED",
  "SAVED",
  "DISCARDED",
]);

const viewField = <T extends z.ZodType>(value: T) =>
  z.object({
    value: value.nullable(),
    // As written in the document, and the masked excerpt it came from: text
    // the model copied, shown as text only.
    text: z.string().nullable(),
    excerpt: z.string().nullable(),
  });

const conditionsShape = {
  startDate: z.iso.date().nullable(),
  endDate: z.iso.date().nullable(),
  noticeDays: z.int().nullable(),
  noticeDeadline: z.iso.date().nullable(),
  autoRenewal: z.boolean().nullable(),
  paymentTerms: z.string().nullable(),
  minMonthlyVolumeCents: z.int().nonnegative().nullable(),
};

export const inheritedFieldSchema = z.enum([
  "endDate",
  "noticeDays",
  "autoRenewal",
  "paymentTerms",
  "minMonthlyVolumeCents",
]);

export const proposalItemSchema = z.object({
  kind: z.enum(["CONTRACT", "AMENDMENT"]),
  number: viewField(z.string()),
  amendmentNumber: viewField(z.int()),
  startDate: viewField(z.iso.date()),
  startsAtSignature: viewField(z.boolean()),
  endDate: viewField(z.iso.date()),
  termMonths: viewField(z.int()),
  signedAt: viewField(z.iso.date()),
  noticeDays: viewField(z.int()),
  autoRenewal: viewField(z.boolean()),
  paymentTerms: viewField(z.string()),
  minMonthlyVolumeCents: viewField(z.int()),
  conditions: z.object(conditionsShape),
  inherited: z.array(inheritedFieldSchema),
});

const knownFlagSchema = z.discriminatedUnion("code", [
  z.object({ code: z.literal("NO_CUSTOMER") }),
  z.object({ code: z.literal("DUPLICATE_CONTRACT"), number: z.string() }),
  z.object({
    code: z.literal("DUPLICATE_AMENDMENT"),
    number: z.string(),
    amendmentNumber: z.int(),
  }),
  z.object({ code: z.literal("WAITING_FOR_CONTRACT"), number: z.string() }),
  z.object({
    code: z.literal("MISSING_FIELDS"),
    item: z.int(),
    fields: z.array(z.string()),
  }),
  z.object({ code: z.literal("TERM_DISAGREES"), item: z.int() }),
  z.object({
    code: z.literal("EXCERPT_NOT_FOUND"),
    item: z.int(),
    field: z.string(),
  }),
]);

// A code the API adds later must not break the screen: it passes with only its
// code, which no warning matches. A known code keeps its whole shape.
const KNOWN_FLAG_CODES = new Set<string>(
  knownFlagSchema.options.map((option) => option.shape.code.value),
);
const flagSchema = z.union([
  knownFlagSchema,
  z.object({
    code: z.string().refine((code) => !KNOWN_FLAG_CODES.has(code)),
  }),
]);

const customerSchema = z
  .object({ code: z.string(), name: z.string().nullable() })
  .nullable();

const uploadedBySchema = z.object({ name: z.string(), role: z.string() });

export const proposalDetailSchema = z.object({
  documentId: z.string(),
  status: proposalStatusSchema,
  document: z.object({
    fileName: z.string(),
    uploadedBy: uploadedBySchema,
    uploadedAt: z.iso.datetime(),
  }),
  customer: customerSchema,
  items: z.array(proposalItemSchema),
  inForce: z.object({ number: z.string(), ...conditionsShape }).nullable(),
  observations: z.array(
    z.object({ text: z.string(), fromDocument: z.boolean() }),
  ),
  flags: z.array(flagSchema),
});

export const queueFlagSchema = z.enum([
  "NO_CUSTOMER",
  "DUPLICATE_CONTRACT",
  "DUPLICATE_AMENDMENT",
  "WAITING_FOR_CONTRACT",
  "MISSING_FIELDS",
  "TERM_DISAGREES",
]);

export const queueItemSchema = z.object({
  documentId: z.string(),
  fileName: z.string(),
  uploadedBy: uploadedBySchema,
  uploadedAt: z.iso.datetime(),
  status: proposalStatusSchema,
  customer: customerSchema,
  contractNumber: z.string().nullable(),
  // Unknown codes are accepted and left out by the queue.
  flags: z.array(z.string()),
});

export const proposalQueueSchema = z.object({
  items: z.array(queueItemSchema),
});

export type ProposalStatus = z.infer<typeof proposalStatusSchema>;
export type ProposalItem = z.infer<typeof proposalItemSchema>;
export type ProposalDetail = z.infer<typeof proposalDetailSchema>;
export type QueueItem = z.infer<typeof queueItemSchema>;
export type QueueFlag = z.infer<typeof queueFlagSchema>;
export type InheritedField = z.infer<typeof inheritedFieldSchema>;

type Conditions = {
  endDate?: string;
  durationMonths?: number;
  noticeDays?: number;
  autoRenewal?: boolean;
  paymentTerms?: string;
  minMonthlyVolumeCents?: number;
  signedAt?: string;
};

// The reviewed values: one per extracted item, of the same kind, never a
// customer (the API reads it from the document).
export type SaveItem =
  | ({ kind: "CONTRACT"; number?: string; startDate?: string } & Conditions)
  | ({
      kind: "AMENDMENT";
      number?: string;
      amendmentNumber?: number;
    } & Conditions);
