import { PageHeader } from "@/shared/ui/page-header";

import { HomeLink } from "./home-link";

export function NoAccessPage() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-lg px-6 py-20 sm:px-10">
      <PageHeader
        title="Você não tem acesso a esta página"
        description="O seu perfil não abre esta página."
      />
      <HomeLink />
    </main>
  );
}
