import { PageHeader } from "@/shared/ui/page-header";

import { HomeLink } from "./home-link";

export function NotAvailablePage() {
  return (
    <main className="flex flex-col gap-lg px-page-x-mobile py-xl tablet:px-page-x tablet:py-3xl">
      <PageHeader
        eyebrow="Em breve"
        title="Esta página ainda não está disponível"
        description="Ela vai entrar no portal em breve."
      />
      <HomeLink />
    </main>
  );
}
