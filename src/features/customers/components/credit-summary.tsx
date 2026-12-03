import { formatCents } from "@/shared/lib/money";
import { ColorField } from "@/shared/ui/color-field";

import type { CustomerProfile } from "../types/customer";

type CreditSummaryProps = {
  // As the API computed them (RN-01); the screen never adds or subtracts.
  credit: CustomerProfile["credit"];
  overdueReceivablesCents: number;
};

type Line = { label: string; cents: number; part?: boolean };

export function CreditSummary({
  credit,
  overdueReceivablesCents,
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
    <div className="grid grid-cols-1 gap-lg tablet:grid-cols-2">
      <div className="flex flex-col items-start gap-sm">
        <div className="w-full">
          <ColorField
            label="Limite disponível"
            value={formatCents(credit.availableCreditCents)}
          />
        </div>
        {/* Outside the navy field: red text on navy would fail AA contrast. */}
        {overLimit ? (
          <span className="inline-block rounded-pill bg-status-error-soft px-2.5 py-xs text-tag text-status-error-alert-ink">
            Acima do limite
          </span>
        ) : null}
      </div>
      <dl className="flex flex-col">
        {lines.map(({ label, cents, part }) => (
          <div
            key={label}
            className={`flex items-baseline justify-between gap-md border-b border-rule py-sm ${part ? "pl-lg" : ""}`}
          >
            <dt
              className={
                part ? "text-small text-muted" : "text-body text-primary"
              }
            >
              {label}
            </dt>
            <dd
              className={`text-right whitespace-nowrap tabular-nums ${part ? "text-small text-muted" : "text-body-strong text-primary"}`}
            >
              {formatCents(cents)}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
