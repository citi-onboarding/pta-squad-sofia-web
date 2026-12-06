import { ApprovalQueue } from "@/features/finance-approval/components/approval-queue";

import type { ApiClient } from "@/shared/lib/api/create-client";
import { PageHeader } from "@/shared/ui/page-header";

type ApprovalsPageProps = { apiClient: ApiClient };

// The finance queue (S2-08). Only FINANCE opens it, and the API checks again.
export function ApprovalsPage({ apiClient }: ApprovalsPageProps) {
  return (
    <main className="flex flex-col gap-lg px-page-x-mobile py-xl tablet:px-page-x tablet:py-3xl">
      <PageHeader
        eyebrow="Financeiro"
        title="Aprovações"
        description="Pedidos bloqueados por crédito que os vendedores encaminharam, do mais antigo para o mais novo. O prazo para decidir é de 3 dias úteis."
      />
      <ApprovalQueue client={apiClient} />
    </main>
  );
}
