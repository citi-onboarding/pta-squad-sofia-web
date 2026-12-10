import { z } from "zod";

import { userRoleSchema } from "./user";

export const auditActionSchema = z.enum([
  "USER_CREATED",
  "PROFILE_CHANGED",
  "ROLE_CHANGED",
  "DEACTIVATED",
  "REACTIVATED",
  "PASSWORD_RESET",
]);

const personSchema = z.object({ id: z.uuid(), name: z.string().nullable() });

// Role and status keep the old and new value; a profile change keeps only
// which fields changed.
const valuesSchema = z.object({
  role: userRoleSchema.optional(),
  active: z.boolean().optional(),
});

export const auditEventSchema = z.object({
  id: z.uuid(),
  action: auditActionSchema,
  actor: personSchema,
  target: personSchema,
  before: valuesSchema.nullable(),
  after: valuesSchema.nullable(),
  changedFields: z.array(z.string()),
  createdAt: z.iso.datetime(),
});

export const auditEventListSchema = z.object({
  events: z.array(auditEventSchema),
});

export type AuditAction = z.infer<typeof auditActionSchema>;
export type AuditEvent = z.infer<typeof auditEventSchema>;
