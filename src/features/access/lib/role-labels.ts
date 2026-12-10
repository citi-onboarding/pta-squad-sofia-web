import type { UserRole } from "../types/user";

export const ROLE_LABELS: Record<UserRole, string> = {
  SELLER: "Vendedor",
  SALES_MANAGER: "Gerente comercial",
  FINANCE: "Financeiro",
  ADMIN: "Administrador",
};

export const ROLES: readonly UserRole[] = [
  "SELLER",
  "SALES_MANAGER",
  "FINANCE",
  "ADMIN",
];
