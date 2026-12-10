import { useQuery } from "@tanstack/react-query";

import type { ApiClient } from "@/shared/lib/api/create-client";
import { Alert } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";
import { Skeleton } from "@/shared/ui/skeleton";

import { customerListQueryOptions } from "../queries/customers-queries";
import type { CustomerSummary, ViewerRole } from "../types/customer";

import { CustomerStatus } from "./customer-status";

export type CustomerListProps = {
  client: ApiClient;
  role: ViewerRole;
  onSelect: (code: string) => void;
};

function initials(legalName: string) {
  return legalName
    .split(/\s+/)
    .filter((word) => word.length > 0)
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join("");
}

function subtitle(role: ViewerRole, total: number) {
  if (role === "SELLER") {
    return `Sua carteira tem ${total} ${total === 1 ? "cliente" : "clientes"}.`;
  }
  return `Todos os clientes, de todas as carteiras (${total}).`;
}

function emptyMessage(role: ViewerRole) {
  // The API already limits a seller to their portfolio (RN-08).
  return role === "SELLER"
    ? "Nenhum cliente encontrado na sua carteira"
    : "Nenhum cliente encontrado";
}

function Row({
  customer,
  onSelect,
}: {
  customer: CustomerSummary;
  onSelect: (code: string) => void;
}) {
  return (
    <li className="border-b border-rule last:border-b-0">
      <button
        type="button"
        onClick={() => onSelect(customer.code)}
        className="flex w-full cursor-pointer items-center gap-md py-md text-left transition duration-quick ease-quick hover:bg-fill focus-visible:shadow-focus-ring focus-visible:outline-hidden"
      >
        <span
          aria-hidden="true"
          className="flex size-11 shrink-0 items-center justify-center rounded-md border border-rule bg-surface text-label text-primary"
        >
          {initials(customer.legalName)}
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-xs">
          <span className="text-body-strong wrap-anywhere text-primary">
            {customer.legalName}
          </span>
          <span className="text-small text-muted">
            {`${customer.code} · ${customer.city}/${customer.state}`}
          </span>
          {customer.status === "ATIVO" ? null : (
            <CustomerStatus status={customer.status} />
          )}
        </span>
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="size-5 shrink-0 text-muted"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="m9 6 6 6-6 6" />
        </svg>
      </button>
    </li>
  );
}

// The list that opens the customers screen, under the search.
export function CustomerList({ client, role, onSelect }: CustomerListProps) {
  const list = useQuery(customerListQueryOptions(client));

  if (list.isError) {
    return (
      <Alert
        tone="error"
        title="Clientes indisponíveis"
        actions={
          <Button variant="secondary" onClick={() => void list.refetch()}>
            Tentar de novo
          </Button>
        }
      >
        Não foi possível carregar os clientes. Tente de novo.
      </Alert>
    );
  }

  if (!list.isSuccess) {
    return (
      <div role="status" className="flex flex-col gap-md">
        <span className="sr-only">Carregando clientes…</span>
        <Skeleton className="h-5 w-64 max-w-full" />
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-16 w-full" />
      </div>
    );
  }

  const { items, total } = list.data;
  if (items.length === 0) {
    return <p className="text-body text-muted">{emptyMessage(role)}</p>;
  }

  return (
    <section className="flex flex-col gap-md">
      <p className="text-body text-muted">{subtitle(role, total)}</p>
      <ul className="flex flex-col border-t border-primary">
        {items.map((customer) => (
          <Row key={customer.code} customer={customer} onSelect={onSelect} />
        ))}
      </ul>
      {total > items.length ? (
        <p className="text-small text-muted">
          {`Mostrando ${items.length} de ${total}. Refine a busca.`}
        </p>
      ) : null}
    </section>
  );
}
