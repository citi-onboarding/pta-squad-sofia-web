import { PageHeader } from "@/shared/ui/page-header";

import { HomeLink } from "./home-link";

export function NoAccessPage() {
  return (
    <main className="flex flex-col gap-lg px-page-x-mobile py-xl min-[760px]:px-page-x min-[760px]:py-3xl">
      <PageHeader
        title="Você não tem acesso a esta página"
        description="O seu perfil não abre esta página."
      />
      <HomeLink />
    </main>
  );
}
