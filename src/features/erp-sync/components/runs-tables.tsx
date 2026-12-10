import { formatCount } from "@/shared/lib/count";
import { DataTable } from "@/shared/ui/data-table";
import type { DataTableColumn } from "@/shared/ui/data-table";

import type { JobRun, SyncRun } from "../types/sync-runs";
import { Situation, When } from "./run-cells";

const ENTITIES = new Map([
  ["customers", "Clientes"],
  ["products", "Produtos e preços"],
  ["receivables", "Títulos"],
]);
const JOBS = new Map([
  ["erp-sync", "Sincronização com o ERP"],
  ["portfolio-from-erp", "Carteira dos vendedores"],
  ["mark-invoiced", "Pedidos faturados"],
  ["stuck-sending-orders", "Pedidos presos no envio"],
  ["erp-reconcile", "Conferência completa"],
  ["contracts-daily", "Prazos dos contratos"],
]);
const ORIGINS = new Map([
  ["SCHEDULED", "Agendada"],
  ["CATCH_UP", "Ao iniciar"],
  ["MANUAL", "Manual"],
]);

const counts = (run: SyncRun) =>
  `${formatCount(run.recordsRead)} lidos · ${formatCount(run.recordsWritten)} gravados`;
const origin = (run: JobRun) => ORIGINS.get(run.origin) ?? run.origin;

const SYNC_COLUMNS: DataTableColumn<SyncRun>[] = [
  { key: "when", header: "Quando", render: (run) => <When run={run} /> },
  {
    key: "run",
    header: "Rodada",
    render: (run) => (
      <span className="flex flex-col">
        {ENTITIES.get(run.entity) ?? run.entity}
        {/* The result column hides below 1024 px. */}
        <span className="text-small text-muted desktop-sm:hidden">
          {counts(run)}
        </span>
      </span>
    ),
  },
  { key: "result", header: "Resultado", secondary: true, render: counts },
  {
    key: "situation",
    header: "Situação",
    render: (run) => <Situation run={run} />,
  },
];

const JOB_COLUMNS: DataTableColumn<JobRun>[] = [
  { key: "when", header: "Quando", render: (run) => <When run={run} /> },
  {
    key: "job",
    header: "Rodada",
    render: (run) => (
      <span className="flex flex-col">
        {JOBS.get(run.jobName) ?? run.jobName}
        <span className="text-small text-muted desktop-sm:hidden">
          {origin(run)}
        </span>
      </span>
    ),
  },
  { key: "origin", header: "Origem", secondary: true, render: origin },
  {
    key: "situation",
    header: "Situação",
    render: (run) => <Situation run={run} />,
  },
];

type TableProps<Row> = { runs: Row[]; onlyFailures: boolean };

const emptyState = (onlyFailures: boolean, title: string) =>
  onlyFailures
    ? {
        title: "Nenhuma falha nesta lista",
        description: "Desligue o filtro para ver todas as rodadas.",
      }
    : { title, description: "Ela aparece aqui depois que rodar." };

export function SyncRunsTable({ runs, onlyFailures }: TableProps<SyncRun>) {
  return (
    <DataTable
      caption="Sincronizações"
      columns={SYNC_COLUMNS}
      rows={runs}
      getRowKey={(run) => `${run.entity} ${run.startedAt}`}
      emptyState={emptyState(onlyFailures, "Nenhuma sincronização registrada")}
    />
  );
}

export function JobRunsTable({ runs, onlyFailures }: TableProps<JobRun>) {
  return (
    <DataTable
      caption="Jobs"
      columns={JOB_COLUMNS}
      rows={runs}
      getRowKey={(run) => `${run.jobName} ${run.startedAt} ${run.status}`}
      emptyState={emptyState(onlyFailures, "Nenhum job registrado")}
    />
  );
}
