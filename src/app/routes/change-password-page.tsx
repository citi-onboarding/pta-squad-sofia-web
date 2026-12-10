import { useNavigate } from "react-router-dom";

import { ChangePasswordForm } from "@/features/auth/components/change-password-form";
import type { ApiClient } from "@/shared/lib/api/create-client";
import { PageHeader } from "@/shared/ui/page-header";

import { HOME_PATH } from "../route-access";
import { useSessionUser } from "../session-user";

type ChangePasswordPageProps = {
  apiClient: ApiClient;
  refreshUser: () => Promise<void>;
};

export function ChangePasswordPage({
  apiClient,
  refreshUser,
}: ChangePasswordPageProps) {
  const pending = useSessionUser().mustChangePassword === true;
  const navigate = useNavigate();

  return (
    <main className="flex flex-col gap-lg px-page-x-mobile py-xl tablet:px-page-x tablet:py-3xl">
      <PageHeader
        variant="entry"
        title="Trocar senha"
        description={
          pending
            ? "Você entrou com uma senha temporária. Crie a sua para continuar usando o portal."
            : "Digite a senha atual e crie uma nova."
        }
      />
      <ChangePasswordForm
        client={apiClient}
        refreshUser={refreshUser}
        pending={pending}
        onDone={() => void navigate(HOME_PATH, { replace: true })}
      />
    </main>
  );
}
