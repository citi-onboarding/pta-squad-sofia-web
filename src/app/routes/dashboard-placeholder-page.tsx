import { PageHeader } from "@/shared/ui/page-header";

// Reserved until Sprint 3, so that the access rule already applies.
export function DashboardPlaceholderPage() {
  return (
    <main className="px-page-x-mobile py-xl tablet:px-page-x tablet:py-3xl">
      <PageHeader
        title="Painel"
        description="Esta página ainda não está disponível."
      />
    </main>
  );
}
