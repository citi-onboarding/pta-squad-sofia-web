import { formatCents } from "@/shared/lib/money";
import { Alert } from "@/shared/ui/alert";
import { ColorField } from "@/shared/ui/color-field";

import { limitExcess } from "../types/order";
import type { Order } from "../types/order";

type SummaryProps = {
  order: Pick<Order, "items" | "totalCents" | "availableCents">;
};

// The total and the available credit as the API returns them (RN-01). The
// notice only warns: the send (S2-07) is what stops an order above the limit.
export function OrderSummary({ order }: SummaryProps) {
  const excess = limitExcess(order);

  return (
    <div className="flex flex-col gap-md">
      <ColorField label="Total" value={formatCents(order.totalCents)} />
      <dl className="flex items-baseline justify-between gap-md border-b border-rule py-sm">
        <dt className="text-body text-primary">Disponível</dt>
        <dd className="text-right text-body-strong whitespace-nowrap text-primary tabular-nums">
          {formatCents(order.availableCents)}
        </dd>
      </dl>
      {excess === null ? null : (
        <Alert
          tone="attention"
          title={`O total passa o limite disponível em ${formatCents(excess)}.`}
        >
          Você ainda pode enviar: o pedido vai ser barrado e poderá ir ao
          financeiro.
        </Alert>
      )}
    </div>
  );
}

// Task owner, 2026-12-03: on small screens the total and the available credit
// stay at the bottom of the screen, above the phone tab bar.
export function SummaryStrip({ order }: SummaryProps) {
  return (
    <section
      aria-label="Total e disponível"
      className="sticky bottom-20 z-10 flex items-center justify-between gap-md rounded-lg bg-primary px-md py-sm text-on-primary shadow-lg tablet:bottom-md desktop:hidden"
    >
      <p className="flex flex-col">
        <span className="text-small text-on-primary-muted">Total</span>
        <span className="text-body-strong whitespace-nowrap tabular-nums">
          {formatCents(order.totalCents)}
        </span>
      </p>
      <p className="flex flex-col text-right">
        <span className="text-small text-on-primary-muted">Disponível</span>
        <span className="text-body-strong whitespace-nowrap tabular-nums">
          {formatCents(order.availableCents)}
        </span>
      </p>
    </section>
  );
}
