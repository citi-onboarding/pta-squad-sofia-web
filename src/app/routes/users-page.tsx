import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { updateUser } from "@/features/access/api/users";
import { DeactivateDialog } from "@/features/access/components/deactivate-dialog";
import { TemporaryPasswordDialog } from "@/features/access/components/temporary-password-dialog";
import { UserFormDialog } from "@/features/access/components/user-form-dialog";
import { UsersTable } from "@/features/access/components/users-table";
import {
  USERS_KEY,
  usersQueryOptions,
} from "@/features/access/queries/access-queries";
import type { User } from "@/features/access/types/user";
import type { ApiClient } from "@/shared/lib/api/create-client";
import { problemMessage } from "@/shared/lib/api/problem-message";
import { Alert } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";
import { PageHeader } from "@/shared/ui/page-header";
import { useToast } from "@/shared/ui/use-toast";

import { useSessionUser } from "../session-user";

type UsersPageProps = {
  apiClient: ApiClient;
};

type Dialog =
  | { kind: "form"; user: User | null }
  | { kind: "password"; user: User }
  | { kind: "deactivate"; user: User }
  | null;

// "Usuários" (S3-10): the administrator creates and edits the accounts.
export function UsersPage({ apiClient }: UsersPageProps) {
  const currentUser = useSessionUser();
  const list = useQuery(usersQueryOptions(apiClient));
  const [dialog, setDialog] = useState<Dialog>(null);
  const toast = useToast();
  const queryClient = useQueryClient();
  const toggle = useMutation({
    mutationFn: (user: User) =>
      updateUser(apiClient, user.id, { active: !user.active }),
    onSuccess: (saved) => {
      setDialog(null);
      toast.showSuccess(
        saved.active ? "Usuário reativado." : "Usuário desativado.",
      );
    },
    onError: (error) => {
      setDialog(null);
      toast.showFailure(
        problemMessage(error, "Não foi possível mudar a situação agora."),
      );
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: USERS_KEY });
    },
  });
  const close = (open: boolean) => {
    if (!open) setDialog(null);
  };

  return (
    <main className="flex flex-col gap-xl px-page-x-mobile py-xl tablet:px-page-x tablet:py-3xl">
      <PageHeader
        title="Usuários"
        description="Crie e edite as contas do portal. A senha temporária precisa ser trocada no primeiro acesso."
        actions={
          <Button
            variant="primary"
            onClick={() => setDialog({ kind: "form", user: null })}
          >
            Novo usuário
          </Button>
        }
      />
      {list.isError ? (
        <Alert
          tone="error"
          title="Usuários indisponíveis"
          actions={
            <Button variant="secondary" onClick={() => void list.refetch()}>
              Tentar de novo
            </Button>
          }
        >
          Não foi possível carregar os usuários agora. Tente de novo.
        </Alert>
      ) : (
        <UsersTable
          users={list.data ?? []}
          currentUserId={currentUser.id}
          loading={list.isPending}
          onEdit={(user) => setDialog({ kind: "form", user })}
          onTemporaryPassword={(user) => setDialog({ kind: "password", user })}
          onToggleActive={(user) => {
            // Reactivating gives access back: it needs no confirmation.
            if (user.active) setDialog({ kind: "deactivate", user });
            else if (!toggle.isPending) toggle.mutate(user);
          }}
        />
      )}
      {dialog?.kind === "form" ? (
        <UserFormDialog
          key={dialog.user?.id ?? "new"}
          client={apiClient}
          user={dialog.user}
          currentUserId={currentUser.id}
          open
          onOpenChange={close}
        />
      ) : null}
      {dialog?.kind === "deactivate" ? (
        <DeactivateDialog
          key={dialog.user.id}
          user={dialog.user}
          pending={toggle.isPending}
          onConfirm={() => {
            if (!toggle.isPending) toggle.mutate(dialog.user);
          }}
          onCancel={() => setDialog(null)}
        />
      ) : null}
      {dialog?.kind === "password" ? (
        <TemporaryPasswordDialog
          key={dialog.user.id}
          client={apiClient}
          user={dialog.user}
          open
          onOpenChange={close}
        />
      ) : null}
    </main>
  );
}
