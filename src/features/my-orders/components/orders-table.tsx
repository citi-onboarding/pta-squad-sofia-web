import type { ReactNode } from "react";

import { formatRecifeDate } from "@/shared/lib/datetime";
import { formatCents } from "@/shared/lib/money";
import { Button } from "@/shared/ui/button";
import { DataTable } from "@/shared/ui/data-table";
import type { DataTableColumn } from "@/shared/ui/data-table";
import { StatusBadge } from "@/shared/ui/status-badge";

import type { ListedOrder } from "../types/my-orders";

export type OrdersTableProps = {
  orders: ListedOrder[];
  loading: boolean;
  page: number;
  pageCount: number;
  // What the empty list offers (the app layer owns the navigation).
  emptyAction: ReactNode;
  onOpen: (id: string) => void;
  onContinue: (id: string) => void;
  onPageChange: (page: number) => void;
};

function columns(
  onContinue: (id: string) => void,
): DataTableColumn<ListedOrder>[] {
  return [
    {
      key: "customer",
      header: "Cliente",
      render: ({ customer }) => (
        <span className="flex flex-col">
          <span>{customer.legalName}</span>
          <span className="text-small text-muted">{customer.code}</span>
        </span>
      ),
    },
    {
      key: "createdAt",
      header: "Data",
      secondary: true,
      render: ({ createdAt }) => formatRecifeDate(createdAt),
    },
    {
      key: "total",
      header: "Total",
      align: "right",
      render: ({ totalCents }) => formatCents(totalCents),
    },
    {
      key: "status",
      header: "Status",
      render: ({ status }) => <StatusBadge status={status} />,
    },
    {
      key: "erp",
      header: "Nº do ERP",
      secondary: true,
      render: ({ erpOrderNumber }) => erpOrderNumber ?? "",
    },
    {
      key: "actions",
      header: "Ações",
      render: ({ id, status }) =>
        status === "DRAFT" ? (
          <Button variant="secondary" onClick={() => onContinue(id)}>
            Continuar
          </Button>
        ) : null,
    },
  ];
}

export function OrdersTable({
  orders,
  loading,
  page,
  pageCount,
  emptyAction,
  onOpen,
  onContinue,
  onPageChange,
}: OrdersTableProps) {
  return (
    <div className="flex flex-col gap-md">
      <DataTable
        caption="Meus pedidos"
        columns={columns(onContinue)}
        rows={orders}
        getRowKey={(order) => order.id}
        loading={loading}
        onRowClick={(order) => onOpen(order.id)}
        emptyState={{
          title: "Você ainda não fez pedidos",
          description:
            "Os pedidos aparecem aqui assim que você salvar o primeiro rascunho.",
          action: emptyAction,
        }}
      />
      {!loading && orders.length > 0 ? (
        <nav
          aria-label="Páginas"
          className="flex flex-wrap items-center justify-between gap-md"
        >
          <Button
            variant="secondary"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
          >
            Anterior
          </Button>
          <span className="text-small text-muted">
            Página {page} de {pageCount}
          </span>
          <Button
            variant="secondary"
            disabled={page >= pageCount}
            onClick={() => onPageChange(page + 1)}
          >
            Próxima
          </Button>
        </nav>
      ) : null}
    </div>
  );
}
