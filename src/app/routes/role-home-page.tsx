import { useQuery } from "@tanstack/react-query";
import { Navigate } from "react-router-dom";

import { ContractNotices } from "@/features/contracts/components/contract-notices";
import { BlockedOrdersCard } from "@/features/blocked-orders/components/blocked-orders-card";
import { blockedSummaryQueryOptions } from "@/features/blocked-orders/queries/blocked-summary-query";
import { SellerRiskHome } from "@/features/customer-risk/components/seller-risk-home";

import type { ApiClient } from "@/shared/lib/api/create-client";
import { PageHeader } from "@/shared/ui/page-header";

import { ROLE_LABELS } from "../role-label";
import { useSessionUser } from "../session-user";
import { AdminHome } from "./admin-home";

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

// "Início" of each role (S3-12, US-001): the seller sees the customers of the
// portfolio at high risk, the sales manager the orders blocked by credit,
// finance opens on the approvals queue and the administrator on its own home.
export function RoleHomePage({ apiClient }: RoleHomePageProps) {
  const { role } = useSessionUser();

  if (role === "ADMIN") {
    return <AdminHome apiClient={apiClient} />;
  }

  if (role === "FINANCE") {
    return <Navigate to="/aprovacoes" replace />;
  }

  return (
    <main className="flex flex-col gap-lg px-page-x-mobile py-xl tablet:px-page-x tablet:py-3xl">
      <PageHeader variant="entry" eyebrow={ROLE_LABELS[role]} title="Início" />
      {role === "SALES_MANAGER" && <ContractNotices client={apiClient} />}
      {role === "SELLER" ? (
        <SellerRiskHome client={apiClient} />
      ) : (
        <SalesManagerBlockedOrders apiClient={apiClient} />
      )}
    </main>
  );
}
