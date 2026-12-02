import { PageHeader } from "@/shared/ui/page-header";

import { HomeLink } from "./home-link";

export function NotAvailablePage() {
  return (
    <main className="flex flex-col gap-lg px-page-x-mobile py-xl min-[760px]:px-page-x min-[760px]:py-3xl">
      <PageHeader
        title="Esta página ainda não está disponível"
        description="Ela vai entrar no portal em breve."
      />
      <HomeLink />
    </main>
  );
}
