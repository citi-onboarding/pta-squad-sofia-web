import { useQuery } from "@tanstack/react-query";
import { useId } from "react";
import { Link } from "react-router-dom";

import type { ApiClient } from "@/shared/lib/api/create-client";
import { formatCalendarDate } from "@/shared/lib/datetime";
import { formatCents } from "@/shared/lib/money";
import { Alert } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";
import { Skeleton } from "@/shared/ui/skeleton";

import {
  customersAtRiskQueryOptions,
  topHighRisk,
} from "../queries/customer-risk-queries";

import { NoContactWarning } from "./no-contact-warning";

type SellerRiskHomeProps = {
  client: ApiClient;
};

const MAX_SHOWN = 5;

export function SellerRiskHome({ client }: SellerRiskHomeProps) {
  const titleId = useId();
  // RN-08: the API answers only the seller's portfolio; no filter here.
  const query = useQuery(customersAtRiskQueryOptions(client));
  const high = topHighRisk(query.data?.items ?? [], MAX_SHOWN);

  return (
    <section
      aria-labelledby={titleId}
      aria-busy={query.isPending ? "true" : undefined}
      className="min-w-0 border-t-2 border-primary pt-md wrap-anywhere"
    >
      <div className="mb-md flex flex-wrap items-baseline justify-between gap-md">
        <h2 id={titleId} className="text-title text-primary">
          Clientes em risco
        </h2>
        <Link
          to="/clientes-em-risco"
          className="text-label text-primary underline underline-offset-4"
        >
          Ver todos
        </Link>
      </div>
      {query.isError ? (
        <Alert
          tone="error"
          title="Não foi possível carregar os clientes em risco"
          actions={
            <Button onClick={() => void query.refetch()}>Tentar de novo</Button>
          }
        >
          Confira a conexão e tente de novo.
        </Alert>
      ) : query.isPending ? (
        <div className="flex flex-col gap-md">
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-full" />
        </div>
      ) : query.data.calculatedAt === null ? (
        <p className="text-body text-muted">O risco ainda não foi calculado.</p>
      ) : high.length === 0 ? (
        <p className="text-body text-muted">
          Nenhum cliente da sua carteira em risco alto.
        </p>
      ) : (
        <ul className="flex flex-col gap-md">
          {high.map((customer) => (
            <li key={customer.customerCode} className="min-w-0">
              <Link
                to={`/clientes/${encodeURIComponent(customer.customerCode)}`}
                className={`rounded-card flex min-w-0 flex-col gap-sm border border-rule bg-surface p-md transition duration-quick ease-quick hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                  customer.needsContact
                    ? "border-l-4 border-l-status-error-dot"
                    : ""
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
                  <span>
                    12 meses {formatCents(customer.revenue12MonthsCents)}
                  </span>
                  {customer.highSince === null ? null : (
                    <span>
                      Em risco alto desde{" "}
                      {formatCalendarDate(customer.highSince)}
                    </span>
                  )}
                </span>
                {customer.needsContact ? <NoContactWarning /> : null}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
