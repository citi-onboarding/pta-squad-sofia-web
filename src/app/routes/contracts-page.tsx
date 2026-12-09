import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { AmendmentsDetail } from "@/features/contracts/components/amendments-detail";
import { ContractsTable } from "@/features/contracts/components/contracts-table";
import { contractsQueryOptions } from "@/features/contracts/queries/contracts-queries";
import type { Contract } from "@/features/contracts/types/contract";

import type { ApiClient } from "@/shared/lib/api/create-client";
import { Alert } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";
import { PageHeader } from "@/shared/ui/page-header";

type ContractsPageProps = {
  apiClient: ApiClient;
};

// "Contratos" (S3-03): the manager's contracts, as the API sorts them.
export function ContractsPage({ apiClient }: ContractsPageProps) {
  const list = useQuery(contractsQueryOptions(apiClient));
  const [amendmentsOf, setAmendmentsOf] = useState<Contract | null>(null);

  return (
    <main className="flex flex-col gap-xl px-page-x-mobile py-xl tablet:px-page-x tablet:py-3xl">
      <PageHeader
        title="Contratos"
        description="Ordenados pela data limite de aviso. Data limite = fim da vigência − aviso prévio."
      />
      {list.isError ? (
        <Alert
          tone="error"
          title="Contratos indisponíveis"
          actions={
            <Button variant="secondary" onClick={() => void list.refetch()}>
              Tentar de novo
            </Button>
          }
        >
          Não foi possível carregar os contratos agora. Tente de novo.
        </Alert>
      ) : (
        <ContractsTable
          contracts={list.data ?? []}
          loading={list.isPending}
          onOpenAmendments={setAmendmentsOf}
        />
      )}
      <AmendmentsDetail
        contract={amendmentsOf}
        onClose={() => setAmendmentsOf(null)}
      />
    </main>
  );
}
