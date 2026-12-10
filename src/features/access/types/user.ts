import { z } from "zod";

// Mirrors the user of the API. `erpSellerCode` holds the ERP seller's name.
export const userRoleSchema = z.enum([
  "SELLER",
  "SALES_MANAGER",
  "FINANCE",
  "ADMIN",
]);

export const userSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  email: z.string(),
  role: userRoleSchema,
  erpSellerCode: z.string().nullable(),
  active: z.boolean(),
  mustChangePassword: z.boolean(),
});

export const userListSchema = z.object({ users: z.array(userSchema) });

export type UserRole = z.infer<typeof userRoleSchema>;
export type User = z.infer<typeof userSchema>;

export type NewUser = {
  name: string;
  email: string;
  role: UserRole;
  erpSellerCode?: string;
  password: string;
};

export type UserChanges = {
  name?: string;
  email?: string;
  role?: UserRole;
  erpSellerCode?: string | null;
  active?: boolean;
};
