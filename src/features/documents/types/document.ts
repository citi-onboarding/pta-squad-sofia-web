import { z } from "zod";

// Public metadata from the API. It never carries the text or the CNPJ map.
export const documentMetadataSchema = z.object({
  id: z.string().min(1),
  status: z.enum(["READ", "UNREADABLE", "TRIAGED"]),
  originalName: z.string(),
  sizeBytes: z.number().int().nonnegative(),
  pageCount: z.number().int().nonnegative(),
  readable: z.boolean(),
  uploadedAt: z.iso.datetime(),
  readAt: z.iso.datetime().nullable(),
});

export type DocumentMetadata = z.infer<typeof documentMetadataSchema>;

export const documentQuotaSchema = z.object({
  limit: z.number().int().positive(),
  usedToday: z.number().int().nonnegative(),
});

export type DocumentQuota = z.infer<typeof documentQuotaSchema>;

export const ORIGINAL_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
] as const;

// The API sets the type it verified by content; anything else is refused.
// Checked by shape: a Blob made by fetch may come from another realm.
export const originalSchema = z
  .custom<Blob>(
    (value) =>
      typeof value === "object" &&
      value !== null &&
      "arrayBuffer" in value &&
      typeof value.arrayBuffer === "function" &&
      "type" in value &&
      typeof value.type === "string",
  )
  .refine((file) => (ORIGINAL_TYPES as readonly string[]).includes(file.type));
