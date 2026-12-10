import { formatRecifeDate, formatRecifeDayTime } from "@/shared/lib/datetime";
import { DataTable } from "@/shared/ui/data-table";
import type { DataTableColumn } from "@/shared/ui/data-table";

import { ROLE_LABELS } from "../lib/role-labels";
import type { AuditAction, AuditEvent } from "../types/audit-event";

type AuditTableProps = {
  events: AuditEvent[];
  loading: boolean;
};

const ACTION_LABELS: Record<AuditAction, string> = {
  USER_CREATED: "Usuário criado",
  PROFILE_CHANGED: "Dados alterados",
  ROLE_CHANGED: "Perfil alterado",
  DEACTIVATED: "Usuário desativado",
  REACTIVATED: "Usuário reativado",
  PASSWORD_RESET: "Nova senha temporária",
};

const FIELD_LABELS: Record<string, string> = {
  name: "nome",
  email: "e-mail",
  erpSellerCode: "vendedor do ERP",
};

const roleOf = (value: string | undefined) =>
  value && value in ROLE_LABELS
    ? ROLE_LABELS[value as keyof typeof ROLE_LABELS]
    : "—";
const statusOf = (active: boolean | undefined) =>
  active === undefined ? "—" : active ? "Ativo" : "Inativo";

// Role and status keep the old and new value; a profile change lists only
// which fields changed, never what they held.
function detailOf(event: AuditEvent): string {
  const { before, after } = event;
  if (event.action === "ROLE_CHANGED") {
    return `Perfil: ${roleOf(before?.role)} → ${roleOf(after?.role)}`;
  }
  if (event.action === "DEACTIVATED" || event.action === "REACTIVATED") {
    return `Situação: ${statusOf(before?.active)} → ${statusOf(after?.active)}`;
  }
  if (event.action === "PROFILE_CHANGED" && event.changedFields.length > 0) {
    return `Campos: ${event.changedFields
      .map((field) => FIELD_LABELS[field] ?? field)
      .join(", ")}`;
  }
  return "—";
}

// Dd/mm/aaaa hh:mm in Recife.
const whenOf = (iso: string) =>
  `${formatRecifeDate(iso)} ${formatRecifeDayTime(iso).slice(6)}`;

const nameOf = (person: { name: string | null }) =>
  person.name ?? "Usuário removido";

export function AuditTable({ events, loading }: AuditTableProps) {
  const columns: DataTableColumn<AuditEvent>[] = [
    {
      key: "when",
      header: "Quando",
      render: (event) => whenOf(event.createdAt),
    },
    {
      key: "actor",
      header: "Quem fez",
      render: (event) => nameOf(event.actor),
    },
    {
      key: "target",
      header: "Quem foi afetado",
      render: (event) => nameOf(event.target),
    },
    {
      key: "action",
      header: "Ação",
      // On the phone the detail column leaves: it goes under the action.
      render: (event) => (
        <span className="flex flex-col gap-xs">
          {ACTION_LABELS[event.action]}
          {detailOf(event) === "—" ? null : (
            <span className="text-small text-muted desktop-sm:hidden">
              {detailOf(event)}
            </span>
          )}
        </span>
      ),
    },
    {
      key: "detail",
      header: "Detalhe",
      secondary: true,
      render: (event) => detailOf(event),
    },
  ];

  return (
    <DataTable
      caption="Eventos de usuários, do mais recente para o mais antigo"
      columns={columns}
      rows={events}
      getRowKey={(event) => event.id}
      loading={loading}
      emptyState={{
        title: "Nenhum evento registrado",
        description: "As mudanças de usuários aparecem aqui.",
      }}
    />
  );
}
