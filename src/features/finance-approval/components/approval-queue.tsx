import { useQuery } from "@tanstack/react-query";

import type { ApiClient } from "@/shared/lib/api/create-client";
import { Alert } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";
import { DataTable } from "@/shared/ui/data-table";
import type { DataTableColumn } from "@/shared/ui/data-table";

import { formatCents, formatDay } from "../lib/format";
import { approvalQueueQueryOptions } from "../queries/approvals-queries";
import type { QueueEntry } from "../types/finance-approval";
import { ApproveDialog } from "./approve-dialog";
import { RefuseDialog } from "./refuse-dialog";

type ApprovalQueueProps = { client: ApiClient };

// Values on the right; the excess and the overdue orders stand out (DESIGN.md).
function columns(client: ApiClient): DataTableColumn<QueueEntry>[] {
  return [
    {
      key: "customer",
      header: "Cliente",
      render: ({ customer }) => (
        <span className="flex flex-col">
          <span>{customer.legalName}</span>
          <span className="text-small font-normal text-muted">
            {customer.code}
          </span>
        </span>
      ),
    },
    { key: "seller", header: "Vendedor", render: ({ seller }) => seller.name },
    {
      key: "total",
      header: "Total",
      align: "right",
      render: ({ totalCents }) => formatCents(totalCents),
    },
    {
      key: "available",
      header: "Limite disponível",
      align: "right",
      render: ({ availableCreditCents }) => formatCents(availableCreditCents),
    },
    {
      key: "excess",
      header: "Excesso",
      align: "right",
      render: ({ excessCents }) => (
        <span className="text-status-error-ink">
          {formatCents(excessCents)}
        </span>
      ),
    },
    {
      key: "due",
      header: "Decidir até",
      render: ({ decisionDueAt, overdue }) => (
        <span className="flex flex-col">
          <span>{formatDay(decisionDueAt)}</span>
          {overdue ? (
            <span className="text-label text-status-error-ink">Atrasado</span>
          ) : null}
        </span>
      ),
    },
    {
      key: "justification",
      header: "Justificativa",
      secondary: true,
      render: ({ justification, returnReason }) => (
        <span className="flex flex-col gap-xs">
          {returnReason ? (
            <span className="text-label text-status-attention-ink">
              {returnReason}
            </span>
          ) : null}
          {/* Typed by the seller: shown as text, never as HTML. */}
          <span>{justification}</span>
        </span>
      ),
    },
    {
      key: "decision",
      header: "Decisão",
      render: (entry) => (
        <span className="flex flex-wrap gap-sm">
          <ApproveDialog client={client} entry={entry} />
          <RefuseDialog client={client} entry={entry} />
        </span>
      ),
    },
  ];
}

// US-008: the orders awaiting finance, oldest first, as the API sends them.
export function ApprovalQueue({ client }: ApprovalQueueProps) {
  const query = useQuery(approvalQueueQueryOptions(client));

  if (query.isError) {
    return (
      <Alert
        tone="error"
        title="Não foi possível carregar a fila"
        actions={
          <Button onClick={() => void query.refetch()}>Tentar de novo</Button>
        }
      >
        <p>Confira a conexão e tente de novo.</p>
      </Alert>
    );
  }

  return (
    <DataTable
      caption="Pedidos aguardando o financeiro"
      columns={columns(client)}
      rows={query.data ?? []}
      getRowKey={(entry) => entry.orderId}
      loading={query.isPending}
      emptyState={{
        title: "Nenhum pedido aguardando o financeiro",
        description:
          "Quando um vendedor encaminhar um pedido bloqueado por crédito, ele aparece aqui.",
      }}
    />
  );
}
