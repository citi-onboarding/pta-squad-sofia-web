import type { UserRole } from "@/features/auth/types/session";

export const ROLE_LABELS: Record<UserRole, string> = {
  SELLER: "Vendedor",
  SALES_MANAGER: "Gerente comercial",
  FINANCE: "Financeiro",
  ADMIN: "Administrador",
};
