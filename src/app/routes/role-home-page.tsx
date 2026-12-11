import { useQuery } from "@tanstack/react-query";

import { ApiStatus } from "@/features/api-connectivity/components/api-status";
import type { UserRole } from "@/features/auth/types/session";
import { ContractNotices } from "@/features/contracts/components/contract-notices";
import { BlockedOrdersCard } from "@/features/blocked-orders/components/blocked-orders-card";
import { blockedSummaryQueryOptions } from "@/features/blocked-orders/queries/blocked-summary-query";

import type { ApiClient } from "@/shared/lib/api/create-client";
import { PageHeader } from "@/shared/ui/page-header";

import { ROLE_LABELS } from "../role-label";
import { useSessionUser } from "../session-user";
import { AdminHome } from "./admin-home";

const DESCRIPTIONS: Record<Exclude<UserRole, "ADMIN">, string> = {
  SELLER: "Consulte clientes e acompanhe os seus pedidos.",
  SALES_MANAGER:
    "Consulte clientes e acompanhe pedidos, o painel e os contratos.",
  FINANCE: "Consulte clientes e decida as aprovações.",
};

type RoleHomePageProps = {
  apiClient: ApiClient;
};

function SalesManagerBlockedOrders({ apiClient }: RoleHomePageProps) {
  const { data, isError, refetch } = useQuery(
    blockedSummaryQueryOptions(apiClient),
  );

  return (
    <BlockedOrdersCard
      summary={data}
      isError={isError}
      onRetry={() => {
        void refetch();
      }}
    />
  );
}

export function RoleHomePage({ apiClient }: RoleHomePageProps) {
  const { role } = useSessionUser();

  if (role === "ADMIN") {
    return <AdminHome apiClient={apiClient} />;
  }

  return (
    <main className="flex flex-col gap-lg px-page-x-mobile py-xl tablet:px-page-x tablet:py-3xl">
      <PageHeader
        variant="entry"
        eyebrow={ROLE_LABELS[role]}
        title="Portal de pedidos"
        description={DESCRIPTIONS[role]}
      />
      <ApiStatus client={apiClient} />
      {role === "SALES_MANAGER" && <ContractNotices client={apiClient} />}
      {role === "SALES_MANAGER" && (
        <SalesManagerBlockedOrders apiClient={apiClient} />
      )}
    </main>
  );
}
