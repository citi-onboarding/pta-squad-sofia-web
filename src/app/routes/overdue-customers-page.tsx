import { OverdueCustomers } from "@/features/dashboard/components/overdue-customers";

import type { ApiClient } from "@/shared/lib/api/create-client";
import { PageHeader } from "@/shared/ui/page-header";

type OverdueCustomersPageProps = {
  apiClient: ApiClient;
};

// S3-04: customers with overdue titles (US-014).
export function OverdueCustomersPage({ apiClient }: OverdueCustomersPageProps) {
  return (
    <main className="flex flex-col gap-lg px-page-x-mobile py-xl tablet:px-page-x tablet:py-3xl">
      <PageHeader
        title="Clientes em atraso"
        description="Do maior atraso para o menor."
      />
      <OverdueCustomers client={apiClient} />
    </main>
  );
}
