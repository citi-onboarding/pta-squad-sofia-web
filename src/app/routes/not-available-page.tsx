import { PageHeader } from "@/shared/ui/page-header";

import { HomeLink } from "./home-link";

export function NotAvailablePage() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-lg px-6 py-20 sm:px-10">
      <PageHeader
        title="Esta página ainda não está disponível"
        description="Ela vai entrar no portal em breve."
      />
      <HomeLink />
    </main>
  );
}
