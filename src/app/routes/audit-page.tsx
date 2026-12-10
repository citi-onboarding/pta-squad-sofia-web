import { useQuery } from "@tanstack/react-query";

import { AuditTable } from "@/features/access/components/audit-table";
import { auditEventsQueryOptions } from "@/features/access/queries/access-queries";
import type { ApiClient } from "@/shared/lib/api/create-client";
import { Alert } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";
import { PageHeader } from "@/shared/ui/page-header";

type AuditPageProps = {
  apiClient: ApiClient;
};

// "Auditoria" (S3-10): who changed which account, newest first.
export function AuditPage({ apiClient }: AuditPageProps) {
  const list = useQuery(auditEventsQueryOptions(apiClient));

  return (
    <main className="flex flex-col gap-xl px-page-x-mobile py-xl tablet:px-page-x tablet:py-3xl">
      <PageHeader
        title="Auditoria"
        description="Os 200 eventos mais recentes de usuários. Nome, e-mail e senha não são guardados."
      />
      {list.isError ? (
        <Alert
          tone="error"
          title="Auditoria indisponível"
          actions={
            <Button variant="secondary" onClick={() => void list.refetch()}>
              Tentar de novo
            </Button>
          }
        >
          Não foi possível carregar os eventos agora. Tente de novo.
        </Alert>
      ) : (
        <AuditTable events={list.data ?? []} loading={list.isPending} />
      )}
    </main>
  );
}
