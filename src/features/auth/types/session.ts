import { z } from "zod";

// Mirrors the answers of the access routes in the portal API.
export const userRoleSchema = z.enum([
  "SELLER",
  "SALES_MANAGER",
  "FINANCE",
  "ADMIN",
]);

export const sessionUserSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  email: z.email(),
  role: userRoleSchema,
  // True until the person replaces a temporary password. Absent means false.
  mustChangePassword: z.boolean().optional(),
});

export const issuedSessionSchema = z.object({
  accessToken: z.string().min(1),
  accessTokenExpiresAt: z.iso.datetime(),
  refreshToken: z.string().min(1),
  refreshTokenExpiresAt: z.iso.datetime(),
  user: sessionUserSchema,
});

export type UserRole = z.infer<typeof userRoleSchema>;
export type SessionUser = z.infer<typeof sessionUserSchema>;
export type IssuedSession = z.infer<typeof issuedSessionSchema>;
