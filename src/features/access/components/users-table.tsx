import { Button } from "@/shared/ui/button";
import { DataTable } from "@/shared/ui/data-table";
import type { DataTableColumn } from "@/shared/ui/data-table";
import { StatusBadge } from "@/shared/ui/status-badge";

import { ROLE_LABELS } from "../lib/role-labels";
import type { User } from "../types/user";

type UsersTableProps = {
  users: User[];
  currentUserId: string;
  loading: boolean;
  onEdit: (user: User) => void;
  onTemporaryPassword: (user: User) => void;
  onToggleActive: (user: User) => void;
};

export function UsersTable({
  users,
  currentUserId,
  loading,
  onEdit,
  onTemporaryPassword,
  onToggleActive,
}: UsersTableProps) {
  const columns: DataTableColumn<User>[] = [
    {
      key: "name",
      header: "Nome",
      // The email lives under the name, so the table fits next to the sidebar;
      // the columns that leave a phone say what they hold in one more line.
      render: (user) => (
        <span className="flex flex-col gap-xs">
          {user.name}
          <span className="text-small font-normal text-muted">
            {user.email}
          </span>
          <span className="text-small font-normal text-muted desktop-sm:hidden">
            {ROLE_LABELS[user.role]}
            {user.erpSellerCode ? ` · ${user.erpSellerCode}` : ""} ·{" "}
            {user.active ? "Ativo" : "Inativo"}
            {user.mustChangePassword ? " · Senha temporária" : ""}
          </span>
        </span>
      ),
    },
    {
      key: "role",
      header: "Perfil",
      secondary: true,
      render: (user) => ROLE_LABELS[user.role],
    },
    {
      key: "seller",
      header: "Vendedor do ERP",
      secondary: true,
      render: (user) => user.erpSellerCode ?? "—",
    },
    {
      key: "status",
      header: "Situação",
      secondary: true,
      render: (user) => (
        <span className="flex flex-col gap-xs">
          <StatusBadge
            display={
              user.active
                ? { label: "Ativo", tone: "ok" }
                : { label: "Inativo", tone: "closed" }
            }
          />
          {user.mustChangePassword ? (
            <span className="text-small text-muted">Senha temporária</span>
          ) : null}
        </span>
      ),
    },
    {
      key: "actions",
      header: "Ações",
      render: (user) => {
        const own = user.id === currentUserId;
        return (
          <span className="flex min-w-36 flex-wrap gap-sm">
            <Button
              variant="secondary"
              aria-label={`Editar ${user.name}`}
              onClick={() => onEdit(user)}
            >
              Editar
            </Button>
            {own ? null : (
              <>
                <Button
                  variant="secondary"
                  aria-label={`Nova senha temporária de ${user.name}`}
                  onClick={() => onTemporaryPassword(user)}
                >
                  Nova senha
                </Button>
                <Button
                  variant={user.active ? "danger" : "secondary"}
                  aria-label={`${user.active ? "Desativar" : "Reativar"} ${user.name}`}
                  onClick={() => onToggleActive(user)}
                >
                  {user.active ? "Desativar" : "Reativar"}
                </Button>
              </>
            )}
          </span>
        );
      },
    },
  ];

  return (
    <DataTable
      caption="Usuários do portal"
      columns={columns}
      rows={users}
      getRowKey={(user) => user.id}
      loading={loading}
      emptyState={{
        title: "Nenhum usuário cadastrado",
        description: "Crie o primeiro usuário em Novo usuário.",
      }}
    />
  );
}
