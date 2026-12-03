import type { ReactNode } from "react";

import { formatCents } from "@/shared/lib/money";
import { ColorField } from "@/shared/ui/color-field";

import type { CustomerProfile } from "../types/customer";

type CreditSummaryProps = {
  // As the API computed them (RN-01); the screen never recomputes the credit.
  credit: CustomerProfile["credit"];
  overdueReceivablesCents: number;
  // The "Atualizado em" badge, shown with the credit.
  badge?: ReactNode;
};

type Line = { label: string; cents: number; part?: boolean };

// How much of the limit is already used, from the API's two amounts. Only this
// proportion is computed on screen; the available credit is the API's.
function UsageMeter({ credit }: { credit: CustomerProfile["credit"] }) {
  const limit = credit.creditLimitCents;
  const used = limit - credit.availableCreditCents;
  const overLimit = credit.availableCreditCents < 0;
  const shown = Math.min(Math.max(used, 0), limit);
  const ratio = limit > 0 ? shown / limit : used > 0 ? 1 : 0;

  return (
    <div
      role="meter"
      aria-label="Limite usado"
      aria-valuemin={0}
      aria-valuemax={limit}
      aria-valuenow={shown}
      aria-valuetext={`${formatCents(used)} usados de ${formatCents(limit)}${overLimit ? ", acima do limite" : ""}`}
      data-over-limit={overLimit || undefined}
      className="relative mt-md h-2 w-full overflow-hidden rounded-pill bg-on-primary/20"
    >
      {/* Error red on navy is 2.42:1, so the full bar has a white outline. */}
      <div
        className={`h-full rounded-pill ${overLimit ? "border border-on-primary bg-status-error-dot" : "bg-on-primary"}`}
        style={{ width: `${String(ratio * 100)}%` }}
      />
    </div>
  );
}

export function CreditSummary({
  credit,
  overdueReceivablesCents,
  badge,
}: CreditSummaryProps) {
  const overLimit = credit.availableCreditCents < 0;
  // PM decision, 2026-12-02: the overdue part sits under "Não pagos" as
  // information, not as one more deduction.
  const lines: Line[] = [
    { label: "Limite de crédito", cents: credit.creditLimitCents },
    { label: "Não pagos", cents: credit.unpaidReceivablesCents },
    { label: "dos quais vencido", cents: overdueReceivablesCents, part: true },
    {
      label: "Pedidos enviados sem título",
      cents: credit.sentOrdersWithoutReceivablesCents,
    },
    {
      label: "Pedidos aprovados ou enviando",
      cents: credit.approvedOrSendingOrdersCents,
    },
  ];

  return (
    <section
      aria-label="Crédito"
      className="grid grid-cols-1 gap-lg tablet:grid-cols-2"
    >
      <div className="flex flex-col items-start gap-sm">
        <div className="w-full">
          <ColorField
            label="Limite disponível"
            value={formatCents(credit.availableCreditCents)}
          >
            <p className="relative mt-xs text-small text-on-primary-muted">
              disponível de {formatCents(credit.creditLimitCents)}
            </p>
            <UsageMeter credit={credit} />
          </ColorField>
        </div>
        {/* Outside the navy field: red text on navy would fail AA contrast. */}
        {overLimit ? (
          <span className="inline-block rounded-pill bg-status-error-soft px-2.5 py-xs text-tag text-status-error-alert-ink">
            Acima do limite
          </span>
        ) : null}
        {badge}
      </div>
      <dl className="flex flex-col">
        {lines.map(({ label, cents, part }) => (
          <div
            key={label}
            className={`flex items-baseline justify-between gap-md border-b border-rule py-sm ${part ? "ml-lg border-l-4 border-l-status-error-dot pl-md" : ""}`}
          >
            <dt
              className={part ? "text-body text-ink" : "text-body text-primary"}
            >
              {label}
            </dt>
            <dd
              className={`text-right whitespace-nowrap tabular-nums ${part ? "text-body-strong text-status-error-ink" : "text-body-strong text-primary"}`}
            >
              {formatCents(cents)}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
