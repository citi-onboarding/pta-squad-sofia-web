import { z } from "zod";

// Mirrors the response of GET /health/live in the portal API.
export const apiHealthSchema = z.object({ status: z.literal("ok") });

export type ApiHealth = z.infer<typeof apiHealthSchema>;
