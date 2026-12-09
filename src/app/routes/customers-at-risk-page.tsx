import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo } from "react";
import { useSearchParams } from "react-router-dom";

import { recordContact } from "@/features/customer-risk/api/record-contact";
import { CustomerAtRiskCard } from "@/features/customer-risk/components/customer-at-risk-card";
import { RiskFiltersBar } from "@/features/customer-risk/components/risk-filters";
import {
  CUSTOMERS_AT_RISK_KEY,
  customersAtRiskQueryOptions,
  filterCustomersAtRisk,
} from "@/features/customer-risk/queries/customer-risk-queries";
import type { RiskFilters } from "@/features/customer-risk/types/customer-risk";

import type { ApiClient } from "@/shared/lib/api/create-client";
import { formatRecifeDate } from "@/shared/lib/datetime";
import { Alert } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";
import { EmptyState } from "@/shared/ui/empty-state";
import { PageHeader } from "@/shared/ui/page-header";
import { Skeleton } from "@/shared/ui/skeleton";

import { useSessionUser } from "../session-user";

type CustomersAtRiskPageProps = {
  apiClient: ApiClient;
};

// The filters live in the address, so a link keeps them.
function readFilters(params: URLSearchParams): RiskFilters {
  return {
    seller: params.get("vendedor") || undefined,
    segment: params.get("segmento") || undefined,
    needsContact: params.get("contato") === "pendente",
  };
}

function writeFilters({ seller, segment, needsContact }: RiskFilters) {
  const params = new URLSearchParams();
  if (seller) params.set("vendedor", seller);
  if (segment) params.set("segmento", segment);
  if (needsContact) params.set("contato", "pendente");
  return params;
}

function countText(count: number) {
  return count === 1 ? "1 cliente" : `${count} clientes`;
}

export function CustomersAtRiskPage({ apiClient }: CustomersAtRiskPageProps) {
  const { role } = useSessionUser();
  const isManager = role === "SALES_MANAGER";
  const [params, setParams] = useSearchParams();
  const queryClient = useQueryClient();
  const query = useQuery(customersAtRiskQueryOptions(apiClient));
  const contact = useMutation({
    mutationFn: (customerCode: string) =>
      recordContact(apiClient, customerCode),
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: CUSTOMERS_AT_RISK_KEY }),
  });

  const filters = readFilters(params);
  // A seller sees only their portfolio, so the portfolio filter is ignored.
  const applied = isManager ? filters : { ...filters, seller: undefined };
  const items = useMemo(() => query.data?.items ?? [], [query.data]);

  const sellers = useMemo(() => {
    const byCode = new Map<string, string>();
    for (const item of items) {
      byCode.set(item.sellerCode, item.sellerName ?? item.sellerCode);
    }
    return [...byCode]
      .map(([code, name]) => ({ code, name }))
      .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
  }, [items]);
  const segments = useMemo(
    () =>
      [...new Set(items.map((item) => item.segment))].sort((a, b) =>
        a.localeCompare(b, "pt-BR"),
      ),
    [items],
  );
  const shown = filterCustomersAtRisk(items, applied);

  return (
    <main className="flex flex-col gap-lg px-page-x-mobile py-xl tablet:px-page-x tablet:py-3xl">
      <PageHeader
        title="Clientes em risco"
        description="Quem pode parar de comprar, com o motivo principal. Recalculado toda semana."
      />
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
        <div className="flex flex-col gap-md" aria-busy="true">
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-32 w-full" />
        </div>
      ) : query.data.calculatedAt === null ? (
        <EmptyState
          title="O risco ainda não foi calculado"
          description="A lista aparece depois da primeira rodada semanal."
        />
      ) : (
        <>
          <RiskFiltersBar
            filters={applied}
            sellers={isManager ? sellers : null}
            segments={segments}
            onChange={(next) =>
              setParams(writeFilters(next), { replace: true })
            }
          />
          <p className="text-caption flex flex-wrap gap-x-lg text-muted">
            <span>{countText(shown.length)}</span>
            <span>
              Calculado em {formatRecifeDate(query.data.calculatedAt)}
            </span>
          </p>
          {contact.isError ? (
            <Alert tone="error" title="O contato não foi registrado">
              Tente de novo.
            </Alert>
          ) : null}
          {items.length === 0 ? (
            <EmptyState
              title="Nenhum cliente em risco"
              description="Na última rodada, nenhum cliente ficou em risco alto ou médio."
            />
          ) : shown.length === 0 ? (
            <EmptyState
              title="Nenhum cliente com esses filtros"
              description="Mude ou limpe os filtros para ver outros clientes."
            />
          ) : (
            <ul className="grid gap-md desktop:grid-cols-2">
              {shown.map((customer) => (
                <li key={customer.customerCode} className="min-w-0">
                  <CustomerAtRiskCard
                    customer={customer}
                    canRecordContact={isManager}
                    recording={
                      contact.isPending &&
                      contact.variables === customer.customerCode
                    }
                    onRecordContact={(code) => contact.mutate(code)}
                  />
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </main>
  );
}
