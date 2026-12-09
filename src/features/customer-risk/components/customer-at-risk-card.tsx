import { useId } from "react";
import { Link } from "react-router-dom";

import { formatCalendarDate, formatRecifeDate } from "@/shared/lib/datetime";
import { formatCents } from "@/shared/lib/money";
import { Button } from "@/shared/ui/button";

import type { CustomerAtRisk } from "../types/customer-risk";

import { RiskBandBadge } from "./risk-band-badge";

type CustomerAtRiskCardProps = {
  customer: CustomerAtRisk;
  // Only the manager records contacts (prototype).
  canRecordContact: boolean;
  recording: boolean;
  onRecordContact: (customerCode: string) => void;
};

function lastContactText({ lastContactAt, lastContactBy }: CustomerAtRisk) {
  if (lastContactAt === null) return null;
  const day = formatRecifeDate(lastContactAt);
  return lastContactBy
    ? `Último contato em ${day}, por ${lastContactBy}`
    : `Último contato em ${day}`;
}

export function CustomerAtRiskCard({
  customer,
  canRecordContact,
  recording,
  onRecordContact,
}: CustomerAtRiskCardProps) {
  const titleId = useId();
  const lastContact = lastContactText(customer);
  const who = [customer.customerCode, customer.sellerName, customer.segment]
    .filter(Boolean)
    .join(" · ");

  return (
    <article
      aria-labelledby={titleId}
      className="rounded-card flex min-w-0 flex-col gap-md border border-rule bg-surface p-lg wrap-anywhere"
    >
      <div className="flex flex-wrap items-start justify-between gap-sm">
        <div className="flex min-w-0 flex-col gap-xs">
          <h2 id={titleId} className="text-title text-primary">
            {customer.customerName}
          </h2>
          <p className="text-caption text-muted">{who}</p>
        </div>
        <RiskBandBadge band={customer.band} />
      </div>
      <p className="text-body text-ink">{customer.reason}</p>
      <p className="text-caption flex flex-wrap gap-x-lg gap-y-xs text-muted">
        <span>
          {customer.lastPurchaseOn === null
            ? "Sem compra registrada"
            : `Última compra ${formatCalendarDate(customer.lastPurchaseOn)}`}
        </span>
        <span>12 meses {formatCents(customer.revenue12MonthsCents)}</span>
      </p>
      {customer.needsContact ? (
        <p className="text-label text-status-error-ink">
          Risco alto sem contato há mais de 5 dias úteis
        </p>
      ) : null}
      <div className="flex flex-wrap items-center gap-sm">
        {lastContact ? (
          <span className="text-caption text-muted">{lastContact}</span>
        ) : canRecordContact ? null : (
          <span className="text-caption text-muted">
            Sem contato registrado
          </span>
        )}
        {canRecordContact ? (
          <Button
            loading={recording}
            onClick={() => onRecordContact(customer.customerCode)}
          >
            {lastContact ? "Registrar novo contato" : "Registrar contato"}
          </Button>
        ) : null}
        <Link
          to={`/clientes/${encodeURIComponent(customer.customerCode)}`}
          className="ml-auto text-label text-primary underline underline-offset-4"
        >
          Abrir cliente
        </Link>
      </div>
    </article>
  );
}
