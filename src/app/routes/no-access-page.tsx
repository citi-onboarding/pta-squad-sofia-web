import { PageHeader } from "@/shared/ui/page-header";

import { ROLE_LABELS } from "../role-label";
import { useSessionUser } from "../session-user";
import { HomeLink } from "./home-link";

export function NoAccessPage() {
  const { role } = useSessionUser();
  const profile = ROLE_LABELS[role].toLowerCase();

  return (
    <main className="flex flex-col gap-lg px-page-x-mobile py-xl tablet:px-page-x tablet:py-3xl">
      <PageHeader
        eyebrow="Acesso"
        title="Você não tem acesso a esta página"
        description={`Ela é de outro perfil. Você entrou como ${profile}. Para pedir acesso, fale com a TI.`}
      />
      <HomeLink />
    </main>
  );
}
