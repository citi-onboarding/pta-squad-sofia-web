import { WeeklyDashboard } from "@/features/dashboard/components/weekly-dashboard";

import type { ApiClient } from "@/shared/lib/api/create-client";
import { PageHeader } from "@/shared/ui/page-header";

type DashboardPageProps = {
  apiClient: ApiClient;
};

// S3-04: the sales manager's week (US-013).
export function DashboardPage({ apiClient }: DashboardPageProps) {
  return (
    <main className="flex flex-col gap-lg px-page-x-mobile py-xl tablet:px-page-x tablet:py-3xl">
      <PageHeader
        title="Painel"
        description="Faturamento da semana, de segunda a domingo."
      />
      <WeeklyDashboard client={apiClient} />
    </main>
  );
}
