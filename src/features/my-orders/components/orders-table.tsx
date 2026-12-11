import type { ReactNode } from "react";

import { formatRecifeDate } from "@/shared/lib/datetime";
import { formatCents } from "@/shared/lib/money";
import { Button } from "@/shared/ui/button";
import { DataTable } from "@/shared/ui/data-table";
import type { DataTableColumn } from "@/shared/ui/data-table";
import { StatusBadge } from "@/shared/ui/status-badge";

import { canActOnOrder, canSeeAllOrders } from "../lib/order-access";
import type { ListedOrder, OrderScope, OrderViewer } from "../types/my-orders";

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
  // S3-15: who looks and which view; the seller column shows in "all".
  viewer?: OrderViewer;
  scope?: OrderScope;
};

function ContinueButton({
  onClick,
  compact = false,
}: {
  onClick: () => void;
  compact?: boolean;
}) {
  return (
    // The S2-01 Button wraps anywhere; "Continuar" stays whole. Under the
    // customer it would set that column's width, so it is 24 px narrower there: at
    // 360 px the three columns then fit, even with a total of R$ 150.000,00.
    <Button
      variant="secondary"
      className={`whitespace-nowrap ${compact ? "px-sm!" : ""}`}
      onClick={onClick}
    >
      Continuar
    </Button>
  );
}

function columns(
  onContinue: (id: string) => void,
  viewer: OrderViewer | undefined,
  showSeller: boolean,
): DataTableColumn<ListedOrder>[] {
  const continues = (order: ListedOrder) =>
    order.status === "DRAFT" && canActOnOrder(viewer, order.seller);
  const sellerColumn: DataTableColumn<ListedOrder>[] = showSeller
    ? [
        {
          key: "seller",
          header: "Vendedor",
          secondary: true,
          render: ({ seller }) => seller.name,
        },
      ]
    : [];

  return [
    {
      key: "customer",
      header: "Cliente",
      // Below 1024 px the date, ERP number, and actions columns go away, so
      // they show here, as in the S2-05 tables (task owner, 2026-12-05).
      render: ({ customer, createdAt, erpOrderNumber, seller }) => (
        <span className="flex flex-col">
          {/* Breaks between words, and inside a word only when it alone does
              not fit. Below 1024 px it adds nothing to the column's width, so
              a long word never widens the table. */}
          <span className="wrap-break-word max-desktop-sm:w-0 max-desktop-sm:min-w-full">
            {customer.legalName}
          </span>
          <span className="text-small font-normal text-muted">
            {customer.code}
            <span className="desktop-sm:hidden">
              {showSeller ? ` · ${seller.name}` : ""}
              {` · ${formatRecifeDate(createdAt)}`}
              {erpOrderNumber === null
                ? ""
                : ` · ERP ${String(erpOrderNumber)}`}
            </span>
          </span>
        </span>
      ),
      after: (order) =>
        continues(order) ? (
          <span className="mt-sm flex desktop-sm:hidden">
            <ContinueButton compact onClick={() => onContinue(order.id)} />
          </span>
        ) : null,
    },
    ...sellerColumn,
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
      secondary: true,
      render: (order) =>
        continues(order) ? (
          <ContinueButton onClick={() => onContinue(order.id)} />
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
  viewer,
  scope = "all",
}: OrdersTableProps) {
  const showSeller = canSeeAllOrders(viewer) && scope === "all";

  return (
    <div className="flex flex-col gap-md">
      <DataTable
        caption={showSeller ? "Pedidos" : "Meus pedidos"}
        columns={columns(onContinue, viewer, showSeller)}
        rows={orders}
        getRowKey={(order) => order.id}
        loading={loading}
        onRowClick={(order) => onOpen(order.id)}
        // "Ações" is hidden on a phone, so "Status" ends the row there.
        flushEndWhenNarrow
        emptyState={
          showSeller
            ? {
                title: "Nenhum pedido encontrado",
                description: "Mude os filtros para ver outros pedidos.",
              }
            : {
                title: "Você ainda não fez pedidos",
                description:
                  "Os pedidos aparecem aqui assim que você salvar o primeiro rascunho.",
                action: emptyAction,
              }
        }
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
