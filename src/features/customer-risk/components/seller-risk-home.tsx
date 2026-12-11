import { useQuery } from "@tanstack/react-query";
import { useId } from "react";
import { Link } from "react-router-dom";

import type { ApiClient } from "@/shared/lib/api/create-client";
import { Alert } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";
import { RiskBandBadge } from "@/shared/ui/risk-band-badge";
import { Skeleton } from "@/shared/ui/skeleton";

import { customersAtRiskQueryOptions } from "../queries/customer-risk-queries";

type SellerRiskHomeProps = {
  client: ApiClient;
};

const MAX_SHOWN = 5;

export function SellerRiskHome({ client }: SellerRiskHomeProps) {
  const titleId = useId();
  // RN-08: the API answers only the seller's portfolio; no filter here.
  const query = useQuery(customersAtRiskQueryOptions(client));
  // The API already ranks HIGH first, by priority; keep that order.
  const high = (query.data?.items ?? [])
    .filter((item) => item.band === "HIGH")
    .slice(0, MAX_SHOWN);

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
            <li
              key={customer.customerCode}
              className="rounded-card flex min-w-0 flex-col gap-sm border border-rule bg-surface p-md"
            >
              <div className="flex flex-wrap items-start justify-between gap-sm">
                <Link
                  to={`/clientes/${encodeURIComponent(customer.customerCode)}`}
                  className="min-w-0 text-label text-primary underline underline-offset-4"
                >
                  {customer.customerName}
                </Link>
                <RiskBandBadge band={customer.band} />
              </div>
              <p className="text-body text-ink">{customer.reason}</p>
              {customer.needsContact ? (
                <p className="text-label text-status-error-ink">
                  Risco alto sem contato há mais de 5 dias úteis
                </p>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
