import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useLocation } from "react-router-dom";

import { ContractNotices } from "@/features/contracts/components/contract-notices";
import { AmendmentsDetail } from "@/features/contracts/components/amendments-detail";
import { ContractsTable } from "@/features/contracts/components/contracts-table";
import { ReviewQueue } from "@/features/contracts/components/review-queue";
import { proposalQueueQueryOptions } from "@/features/contracts/queries/contract-proposals-queries";
import { contractsQueryOptions } from "@/features/contracts/queries/contracts-queries";
import type { Contract } from "@/features/contracts/types/contract";

import type { ApiClient } from "@/shared/lib/api/create-client";
import { Alert } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";
import { PageHeader } from "@/shared/ui/page-header";

type ContractsPageProps = {
  apiClient: ApiClient;
};

// What the review page says after a save or a discard (S3-06).
function noticeOf(state: unknown) {
  const notice = (state as { notice?: unknown } | null)?.notice;
  return typeof notice === "string" ? notice : null;
}

// "Contratos" (S3-03): the manager's contracts, as the API sorts them, below
// the contracts waiting for review (S3-06).
export function ContractsPage({ apiClient }: ContractsPageProps) {
  const list = useQuery(contractsQueryOptions(apiClient));
  const queue = useQuery(proposalQueueQueryOptions(apiClient));
  const notice = noticeOf(useLocation().state);
  const [amendmentsOf, setAmendmentsOf] = useState<Contract | null>(null);

  return (
    <main className="flex flex-col gap-xl px-page-x-mobile py-xl tablet:px-page-x tablet:py-3xl">
      <PageHeader
        title="Contratos"
        description="Ordenados pela data limite de aviso. Data limite = fim da vigência − aviso prévio."
      />
      {notice ? (
        <Alert tone="ok" title={notice}>
          {null}
        </Alert>
      ) : null}
      <ContractNotices client={apiClient} />
      <ReviewQueue
        items={queue.data}
        failed={queue.isError}
        onRetry={() => void queue.refetch()}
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
