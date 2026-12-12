import { Link } from "react-router-dom";

import { formatCalendarDate } from "@/shared/lib/datetime";
import { formatCents } from "@/shared/lib/money";

import type { CustomerAtRisk } from "../types/customer-risk";

import { NoContactWarning } from "./no-contact-warning";

// One HIGH customer on the seller's home: the whole card opens the profile,
// so there is a single link and no link inside it.
export function SellerRiskCard({ customer }: { customer: CustomerAtRisk }) {
  return (
    <Link
      to={`/clientes/${encodeURIComponent(customer.customerCode)}`}
      className={`rounded-card flex min-w-0 flex-col gap-sm border border-rule bg-surface p-md transition duration-quick ease-quick hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
        customer.needsContact ? "border-l-4 border-l-status-error-dot" : ""
      }`}
    >
      <div className="flex min-w-0 flex-col items-start gap-xs tablet:flex-row-reverse tablet:items-start tablet:justify-between tablet:gap-sm">
        <span className="shrink-0 rounded-pill bg-status-error-soft px-sm py-xs text-label text-status-error-ink">
          Risco alto
        </span>
        <span className="min-w-0 text-body-strong text-primary">
          {customer.customerName}
        </span>
      </div>
      <span className="text-body text-ink">{customer.reason}</span>
      <span className="text-caption flex flex-wrap gap-x-lg gap-y-xs text-muted">
        <span>
          {customer.lastPurchaseOn === null
            ? "Sem compra registrada"
            : `Última compra ${formatCalendarDate(customer.lastPurchaseOn)}`}
        </span>
        <span>12 meses {formatCents(customer.revenue12MonthsCents)}</span>
        {customer.highSince === null ? null : (
          <span>
            Em risco alto desde {formatCalendarDate(customer.highSince)}
          </span>
        )}
      </span>
      {customer.needsContact ? <NoContactWarning /> : null}
    </Link>
  );
}
