import { Drawer } from "@base-ui/react/drawer";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";

import {
  formatCalendarDate,
  formatRecifeDate,
  formatRecifeDayTime,
} from "@/shared/lib/datetime";
import { formatCents } from "@/shared/lib/money";
import { Button } from "@/shared/ui/button";
import { findOrderStatus } from "@/shared/ui/order-status";
import { Skeleton } from "@/shared/ui/skeleton";
import { StatusBadge } from "@/shared/ui/status-badge";

import { canActOnOrder } from "../lib/order-access";
import type { OrderDetail, OrderViewer } from "../types/my-orders";

export type OrderDetailView =
  | { kind: "closed" }
  | { kind: "loading" }
  | { kind: "ready"; order: OrderDetail }
  | { kind: "not-found" }
  | { kind: "error" };

type OrderDetailDrawerProps = {
  view: OrderDetailView;
  onClose: () => void;
  onRetry: () => void;
  // S3-15: another seller's order, or any order for finance, is read only.
  viewer?: OrderViewer;
};

// Receivable statuses come as ERP words; an unknown one is shown as it came.
const RECEIVABLE_STATUSES: Record<string, string> = {
  PAGO: "Pago",
  EM_ABERTO: "Em aberto",
  VENCIDO: "Vencido",
};

const statusLabel = (status: string) =>
  findOrderStatus(status)?.label ?? status;

// The Base UI Drawer is modal: it traps the focus and closes on Escape.
export function OrderDetailDrawer({
  view,
  onClose,
  onRetry,
  viewer,
}: OrderDetailDrawerProps) {
  return (
    <Drawer.Root
      open={view.kind !== "closed"}
      modal
      swipeDirection="right"
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <Drawer.Portal>
        {/* Above the portal's top bar and tab bar (z-20), so they cannot take a
            tap or the focus while the page is hidden. */}
        <Drawer.Backdrop className="fixed inset-0 z-30 bg-scrim" />
        <Drawer.Viewport className="fixed inset-0 z-30 flex justify-end">
          <Drawer.Popup className="flex h-full w-full flex-col gap-lg overflow-y-auto bg-surface px-md py-xl shadow-float tablet:w-144 tablet:px-xl">
            <Content view={view} viewer={viewer} onRetry={onRetry} />
          </Drawer.Popup>
        </Drawer.Viewport>
      </Drawer.Portal>
    </Drawer.Root>
  );
}

function Content({
  view,
  viewer,
  onRetry,
}: Pick<OrderDetailDrawerProps, "view" | "onRetry" | "viewer">) {
  switch (view.kind) {
    case "ready":
      return (
        <Detail
          order={view.order}
          readOnly={!canActOnOrder(viewer, view.order.seller)}
        />
      );
    case "not-found":
      return (
        <Panel title="Pedido não encontrado">
          <p>
            Este pedido não existe ou não é seu. Volte à lista para escolher
            outro.
          </p>
        </Panel>
      );
    case "error":
      return (
        <Panel title="Pedido indisponível">
          <p>Não foi possível abrir o pedido agora.</p>
          <div>
            <Button variant="secondary" onClick={onRetry}>
              Tentar de novo
            </Button>
          </div>
        </Panel>
      );
    default:
      return (
        <Panel title="Carregando pedido">
          <Skeleton className="h-6 w-2/3" />
          <Skeleton className="h-24 w-full" />
        </Panel>
      );
  }
}

function Panel({
  title,
  aside,
  children,
}: {
  title: ReactNode;
  aside?: ReactNode;
  children: ReactNode;
}) {
  return (
    <>
      <div className="flex items-start justify-between gap-md">
        <div className="flex flex-col gap-xs">
          <Drawer.Title className="text-title-page text-ink">
            {title}
          </Drawer.Title>
          {aside}
        </div>
        <Drawer.Close className="rounded-md px-sm py-xs text-label text-primary underline underline-offset-4">
          Fechar
        </Drawer.Close>
      </div>
      {children}
    </>
  );
}

// The statuses with something left to do on the order page: forward, cancel,
// or send again.
const OPENABLE = ["CREDIT_BLOCKED", "SEND_ERROR", "REFUSED"];

function Detail({
  order,
  readOnly,
}: {
  order: OrderDetail;
  readOnly: boolean;
}) {
  return (
    <Panel
      title={order.customer.legalName}
      aside={
        <span className="text-small text-muted">{order.customer.code}</span>
      }
    >
      <dl className="grid grid-cols-2 gap-md text-body">
        <div>
          <dt className="text-small text-muted">Status</dt>
          <dd>
            <StatusBadge status={order.status} />
          </dd>
        </div>
        <div>
          <dt className="text-small text-muted">Data</dt>
          <dd>{formatRecifeDate(order.createdAt)}</dd>
        </div>
        <div>
          <dt className="text-small text-muted">Total</dt>
          <dd>{formatCents(order.totalCents)}</dd>
        </div>
        <div>
          <dt className="text-small text-muted">Nº do ERP</dt>
          <dd>{order.erpOrderNumber ?? "—"}</dd>
        </div>
        <div className="col-span-2">
          <dt className="text-small text-muted">Vendedor</dt>
          <dd className="wrap-break-word">{order.seller.name}</dd>
        </div>
      </dl>
      {order.erpTotalCents === null ||
      order.erpTotalDifferenceCents === null ? null : (
        <p className="text-body">
          {erpTotalText(order.erpTotalCents, order.erpTotalDifferenceCents)}
        </p>
      )}
      {readOnly ? (
        <p className="text-small text-muted">
          Somente leitura: só o vendedor do pedido pode alterá-lo.
        </p>
      ) : null}
      {!readOnly && OPENABLE.includes(order.status) ? (
        <Link
          to={`/pedidos/${order.id}/editar`}
          className="self-start rounded-md px-sm py-xs text-label text-primary underline underline-offset-4"
        >
          Abrir pedido
        </Link>
      ) : null}
      <Items order={order} />
      <History order={order} />
      <Receivables order={order} />
    </Panel>
  );
}

function erpTotalText(erpTotalCents: number, differenceCents: number) {
  const registered = `O ERP registrou ${formatCents(erpTotalCents)}`;

  if (differenceCents === 0) return `${registered}, o mesmo total do portal`;

  const side = differenceCents > 0 ? "a mais" : "a menos";
  return `${registered}, ${formatCents(Math.abs(differenceCents))} ${side} que o portal`;
}

const CELL = "py-xs pr-sm text-left align-top break-words last:pr-0";
// Below 760 px a secondary column hides, and its content shows under the first
// column, as in the list.
const WIDE_CELL = `${CELL} max-tablet:hidden`;
const NARROW = "tablet:hidden";

function Items({ order }: { order: OrderDetail }) {
  return (
    <table className="w-full text-small">
      <caption className="text-left text-title text-ink">
        Itens do pedido
      </caption>
      <thead>
        <tr>
          <th className={CELL}>
            <span className="max-tablet:hidden">Código</span>
            <span className={NARROW}>Produto</span>
          </th>
          <th className={WIDE_CELL}>Descrição</th>
          <th className={WIDE_CELL}>Qtd.</th>
          <th className={WIDE_CELL}>Preço</th>
          <th className={CELL}>Subtotal</th>
        </tr>
      </thead>
      <tbody>
        {order.items.map((item) => (
          <tr key={item.productCode}>
            <td className={CELL}>
              <span className="max-tablet:hidden">{item.productCode}</span>
              <span className={NARROW}>
                <span className="block">{item.description}</span>
                <span className="block text-muted">{`${item.productCode} · ${item.unit}`}</span>
                <span className="block text-muted">{`${String(item.quantity)} × ${formatCents(item.unitPriceCents)}`}</span>
              </span>
            </td>
            <td className={WIDE_CELL}>
              <span className="block">{item.description}</span>
              <span className="block text-muted">{item.unit}</span>
            </td>
            <td className={WIDE_CELL}>{item.quantity}</td>
            <td className={WIDE_CELL}>{formatCents(item.unitPriceCents)}</td>
            <td className={CELL}>{formatCents(item.subtotalCents)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function History({ order }: { order: OrderDetail }) {
  return (
    <section className="flex flex-col gap-sm">
      <h3 id="order-history" className="text-title text-ink">
        Histórico
      </h3>
      <ol aria-labelledby="order-history" className="flex flex-col gap-sm">
        {order.history.map((entry) => (
          <li key={`${entry.at}-${entry.toStatus}`} className="text-small">
            <span>
              {[
                formatRecifeDayTime(entry.at),
                entry.actorName ?? "sistema",
                entry.fromStatus === null
                  ? statusLabel(entry.toStatus)
                  : `${statusLabel(entry.fromStatus)} → ${statusLabel(entry.toStatus)}`,
              ].join(" · ")}
            </span>
            {entry.reason === null ? null : (
              <p className="text-muted">{entry.reason}</p>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}

function Receivables({ order }: { order: OrderDetail }) {
  if (order.receivables.length === 0) {
    return <p className="text-small text-muted">Nenhum título gerado ainda.</p>;
  }

  return (
    <table className="w-full text-small">
      <caption className="text-left text-title text-ink">
        Títulos gerados
      </caption>
      <thead>
        <tr>
          <th className={CELL}>Número</th>
          <th className={WIDE_CELL}>Parcela</th>
          <th className={CELL}>Valor</th>
          <th className={WIDE_CELL}>Vencimento</th>
          <th className={CELL}>Status</th>
        </tr>
      </thead>
      <tbody>
        {order.receivables.map((receivable) => (
          <tr key={`${receivable.number}-${receivable.installment}`}>
            <td className={CELL}>
              {receivable.number}
              <span className={`block text-muted ${NARROW}`}>
                {`Parcela ${receivable.installment} · vence ${formatCalendarDate(receivable.dueOn)}`}
              </span>
            </td>
            <td className={WIDE_CELL}>{receivable.installment}</td>
            <td className={CELL}>{formatCents(receivable.amountCents)}</td>
            <td className={WIDE_CELL}>
              {formatCalendarDate(receivable.dueOn)}
            </td>
            <td className={CELL}>
              {RECEIVABLE_STATUSES[receivable.status] ?? receivable.status}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
