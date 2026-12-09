import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

import type { ApiClient } from "@/shared/lib/api/create-client";
import { formatCents } from "@/shared/lib/money";
import { Alert } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";
import { ColorField } from "@/shared/ui/color-field";
import { DataTable } from "@/shared/ui/data-table";
import type { DataTableColumn } from "@/shared/ui/data-table";
import { LastSyncBadge } from "@/shared/ui/last-sync-badge";
import { Section } from "@/shared/ui/section";
import { Skeleton } from "@/shared/ui/skeleton";

import type { DashboardWeek } from "../api/dashboard-api";
import { dashboardWeekQueryOptions } from "../queries/dashboard-queries";

import {
  formatChangePercent,
  formatSignedCents,
  formatWeek,
  sellerLabel,
  shiftDays,
} from "./dashboard-format";

type SellerRow = DashboardWeek["bySeller"][number];
type StateRow = DashboardWeek["byState"][number];

const SELLER_COLUMNS: DataTableColumn<SellerRow>[] = [
  {
    key: "seller",
    header: "Vendedor",
    render: (row) => sellerLabel(row.sellerCode, row.sellerName),
  },
  {
    key: "sales",
    header: "Faturamento",
    align: "right",
    render: (row) => formatCents(row.salesCents),
  },
];

const STATE_COLUMNS: DataTableColumn<StateRow>[] = [
  { key: "state", header: "Estado", render: (row) => row.state },
  {
    key: "sales",
    header: "Faturamento",
    align: "right",
    render: (row) => formatCents(row.salesCents),
  },
];

const NO_SALES = {
  title: "Nenhum título emitido nesta semana",
  description: "Escolha outra semana para comparar.",
};

type WeeklyDashboardProps = {
  client: ApiClient;
};

// US-013: sales are invoiced titles (G45); every number comes from the API.
export function WeeklyDashboard({ client }: WeeklyDashboardProps) {
  // Undefined is the current week in Recife, as the API decides.
  const [week, setWeek] = useState<string | undefined>(undefined);
  const { data, isError, refetch } = useQuery(
    dashboardWeekQueryOptions(client, week),
  );

  if (isError) {
    return (
      <Alert
        tone="error"
        title="Não foi possível carregar agora"
        actions={
          <Button variant="navy" onClick={() => void refetch()}>
            Tentar de novo
          </Button>
        }
      >
        {null}
      </Alert>
    );
  }

  const start = data?.week.start;

  return (
    <div className="flex flex-col gap-lg">
      <div className="flex flex-wrap items-center justify-between gap-md">
        <div className="flex flex-col gap-xs">
          <p className="text-eyebrow text-muted">Semana</p>
          {data ? (
            <p className="text-body-strong text-primary">
              {formatWeek(data.week)}
            </p>
          ) : (
            <Skeleton className="h-5 w-56" />
          )}
          <LastSyncBadge lastSyncAt={data?.lastSuccessfulSyncAt ?? null} />
        </div>
        <nav aria-label="Escolha da semana" className="flex flex-wrap gap-sm">
          <Button
            disabled={start === undefined}
            onClick={() => start && setWeek(shiftDays(start, -7))}
          >
            Semana anterior
          </Button>
          <Button
            disabled={week === undefined}
            onClick={() => setWeek(undefined)}
          >
            Semana atual
          </Button>
          <Button
            disabled={start === undefined}
            onClick={() => start && setWeek(shiftDays(start, 7))}
          >
            Próxima semana
          </Button>
        </nav>
      </div>

      {data ? (
        <div className="grid gap-md tablet:grid-cols-3">
          <div data-testid="week-sales" className="tablet:col-span-2">
            <ColorField
              label="Faturamento da semana"
              value={formatCents(data.salesCents)}
            >
              <p
                data-testid="week-change"
                className="relative mt-sm text-body text-on-primary-subtle tabular-nums"
              >
                {formatSignedCents(data.changeCents)} (
                {formatChangePercent(data.changePercent)}) sobre a semana
                anterior, {formatCents(data.previousSalesCents)}
              </p>
            </ColorField>
          </div>
          <dl
            data-testid="portal-orders"
            className="border-subtle flex flex-col justify-center gap-xs rounded-xl border p-lg"
          >
            <dt className="text-eyebrow text-muted">Pedidos pelo portal</dt>
            <dd className="text-figure font-semibold text-primary tabular-nums">
              {data.portalOrders.count}
            </dd>
            <dd className="text-right text-body text-muted tabular-nums">
              {formatCents(data.portalOrders.totalCents)}
            </dd>
          </dl>
        </div>
      ) : (
        <Skeleton className="h-36 w-full" />
      )}

      <div className="grid gap-lg desktop-sm:grid-cols-2">
        <Section title="Por vendedor">
          <DataTable
            caption="Vendas por vendedor"
            columns={SELLER_COLUMNS}
            rows={data?.bySeller ?? []}
            getRowKey={(row) => row.sellerCode}
            emptyState={NO_SALES}
            loading={data === undefined}
          />
        </Section>
        <Section title="Por estado">
          <DataTable
            caption="Vendas por estado"
            columns={STATE_COLUMNS}
            rows={data?.byState ?? []}
            getRowKey={(row) => row.state}
            emptyState={NO_SALES}
            loading={data === undefined}
          />
        </Section>
      </div>
    </div>
  );
}
