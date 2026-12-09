import { useQuery } from "@tanstack/react-query";
import { useId, useState } from "react";

import type { ApiClient } from "@/shared/lib/api/create-client";
import { formatCalendarDate } from "@/shared/lib/datetime";
import { formatCents } from "@/shared/lib/money";
import { Alert } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";
import { DataTable } from "@/shared/ui/data-table";
import type { DataTableColumn } from "@/shared/ui/data-table";
import { Section } from "@/shared/ui/section";

import type { OverdueCustomerRow, OverdueTitle } from "../api/dashboard-api";
import {
  overdueCustomerQueryOptions,
  overdueCustomersQueryOptions,
} from "../queries/dashboard-queries";

import { daysLabel, sellerLabel } from "./dashboard-format";

const CUSTOMER_COLUMNS: DataTableColumn<OverdueCustomerRow>[] = [
  {
    key: "customer",
    header: "Cliente",
    render: (row) => (
      <span className="flex flex-col items-start gap-xs">
        <span className="text-body-strong text-primary">{row.legalName}</span>
        <span className="text-small text-muted">
          {row.code} · {row.state}
        </span>
      </span>
    ),
  },
  {
    key: "seller",
    header: "Vendedor",
    secondary: true,
    render: (row) => sellerLabel(row.sellerCode, row.sellerName),
  },
  {
    key: "delay",
    header: "Maior atraso",
    align: "right",
    render: (row) => daysLabel(row.maxDaysOverdue),
  },
  {
    key: "overdue",
    header: "Valor vencido",
    align: "right",
    render: (row) => formatCents(row.overdueCents),
  },
];

const SOURCES: Record<OverdueTitle["source"], string> = {
  ERP: "ERP",
  SPREADSHEET: "planilha",
};

const TITLE_COLUMNS: DataTableColumn<OverdueTitle>[] = [
  { key: "number", header: "Título", render: (row) => String(row.number) },
  {
    key: "installment",
    header: "Parcela",
    secondary: true,
    render: (row) => row.installment,
  },
  {
    key: "dueOn",
    header: "Vencimento",
    render: (row) => formatCalendarDate(row.dueOn),
  },
  {
    key: "source",
    header: "Origem",
    secondary: true,
    render: (row) => SOURCES[row.source],
  },
  {
    key: "delay",
    header: "Atraso",
    align: "right",
    render: (row) => daysLabel(row.daysOverdue),
  },
  {
    key: "amount",
    header: "Valor",
    align: "right",
    render: (row) => formatCents(row.amountCents),
  },
];

function LoadError({ onRetry }: { onRetry: () => void }) {
  return (
    <Alert
      tone="error"
      title="Não foi possível carregar agora"
      actions={
        <Button variant="navy" onClick={onRetry}>
          Tentar de novo
        </Button>
      }
    >
      {null}
    </Alert>
  );
}

function CustomerTitles({ client, code }: { client: ApiClient; code: string }) {
  const { data, isError, refetch } = useQuery(
    overdueCustomerQueryOptions(client, code),
  );

  if (isError) return <LoadError onRetry={() => void refetch()} />;

  const name = data?.customer.legalName ?? code;

  return (
    <Section title={`Títulos vencidos de ${name}`}>
      {data && (
        <p className="mb-md text-right text-body-strong text-primary tabular-nums">
          {formatCents(data.overdueCents)}
        </p>
      )}
      <DataTable
        caption={`Títulos vencidos de ${name}`}
        columns={TITLE_COLUMNS}
        rows={data?.receivables ?? []}
        getRowKey={(row) => String(row.number)}
        emptyState={{
          title: "Nenhum título vencido",
          description: "Os títulos deste cliente estão em dia.",
        }}
        loading={data === undefined}
      />
    </Section>
  );
}

type OverdueCustomersProps = {
  client: ApiClient;
};

// US-014: longest delay first, as the API orders it.
export function OverdueCustomers({ client }: OverdueCustomersProps) {
  const filterId = useId();
  const [sellerCode, setSellerCode] = useState<string | undefined>();
  const [chosen, setChosen] = useState<string | undefined>();
  // The seller list comes from the unfiltered answer, so it never shrinks.
  const all = useQuery(overdueCustomersQueryOptions(client, undefined));
  const list = useQuery(overdueCustomersQueryOptions(client, sellerCode));

  if (all.isError || list.isError) {
    return (
      <LoadError
        onRetry={() => {
          void all.refetch();
          void list.refetch();
        }}
      />
    );
  }

  const customers = list.data?.customers ?? [];
  const count = customers.length;

  return (
    <div className="flex flex-col gap-lg">
      <div className="flex flex-wrap items-end justify-between gap-md">
        <label htmlFor={filterId} className="flex flex-col gap-xs">
          <span className="text-eyebrow text-muted">Vendedor</span>
          <select
            id={filterId}
            className="border-subtle rounded-md border bg-surface px-md py-sm text-body"
            value={sellerCode ?? ""}
            onChange={(event) => {
              setSellerCode(event.target.value || undefined);
              setChosen(undefined);
            }}
          >
            <option value="">Todos os vendedores</option>
            {(all.data?.sellers ?? []).map((seller) => (
              <option key={seller.code} value={seller.code}>
                {sellerLabel(seller.code, seller.name)}
              </option>
            ))}
          </select>
        </label>
        {list.data && (
          <p role="status" className="text-small text-muted">
            {count === 1 ? "1 cliente" : `${String(count)} clientes`}
          </p>
        )}
      </div>
      <DataTable
        caption="Clientes em atraso"
        columns={CUSTOMER_COLUMNS}
        rows={customers}
        getRowKey={(row) => row.code}
        emptyState={{
          title: "Nenhum cliente em atraso",
          description: "Nenhum título vencido sem pagamento.",
        }}
        loading={list.data === undefined}
        onRowClick={(row) => setChosen(row.code)}
      />
      {chosen && <CustomerTitles client={client} code={chosen} />}
    </div>
  );
}
