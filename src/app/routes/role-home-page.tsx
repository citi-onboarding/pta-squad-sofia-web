import { ApiStatus } from "@/features/api-connectivity/components/api-status";
import type { UserRole } from "@/features/auth/types/session";

import type { ApiClient } from "@/shared/lib/api/create-client";
import { PageHeader } from "@/shared/ui/page-header";

import { ROLE_LABELS } from "../role-label";
import { useSessionUser } from "../session-user";

const DESCRIPTIONS: Record<UserRole, string> = {
  SELLER: "Consulte clientes e acompanhe os seus pedidos.",
  SALES_MANAGER:
    "Consulte clientes e acompanhe pedidos, o painel e os contratos.",
  FINANCE: "Consulte clientes e decida as aprovações.",
  ADMIN: "O portal ainda não tem telas para o seu perfil.",
};

type RoleHomePageProps = {
  apiClient: ApiClient;
};

export function RoleHomePage({ apiClient }: RoleHomePageProps) {
  const { role } = useSessionUser();

  return (
    <main className="flex flex-col gap-lg px-page-x-mobile py-xl min-[760px]:px-page-x min-[760px]:py-3xl">
      <PageHeader
        variant="entry"
        eyebrow={ROLE_LABELS[role]}
        title="Portal de pedidos"
        description={DESCRIPTIONS[role]}
      />
      <ApiStatus client={apiClient} />
    </main>
  );
}
