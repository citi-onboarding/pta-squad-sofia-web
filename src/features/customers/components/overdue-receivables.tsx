import { formatCalendarDate } from "@/shared/lib/datetime";
import { formatCents } from "@/shared/lib/money";
import { DataTable } from "@/shared/ui/data-table";
import type { DataTableColumn } from "@/shared/ui/data-table";
import { Section } from "@/shared/ui/section";
import { Tag } from "@/shared/ui/tag";

import type { OverdueReceivable } from "../types/customer";

const SOURCES: Record<OverdueReceivable["source"], string> = {
  ERP: "ERP",
  SPREADSHEET: "planilha",
};

function daysLabel(days: number) {
  return days === 1 ? "1 dia" : `${String(days)} dias`;
}

const columns: DataTableColumn<OverdueReceivable>[] = [
  {
    key: "number",
    header: "Título",
    // Below 1024 px the "Vencimento" and "Origem" columns go away, so the due
    // date and the source show here (task owner, 2026-12-04); from 1024 px the
    // columns show them instead.
    render: (row) => (
      <span className="flex flex-col items-start gap-xs">
        {String(row.number)}
        <span className="flex flex-col items-start gap-xs desktop-sm:hidden">
          <span className="text-small text-muted">
            {formatCalendarDate(row.dueOn)}
          </span>
          <Tag>{SOURCES[row.source]}</Tag>
        </span>
      </span>
    ),
  },
  {
    key: "installment",
    header: "Parcela",
    secondary: true,
    render: (row) => row.installment,
  },
  {
    key: "amount",
    header: "Valor",
    align: "right",
    render: (row) => formatCents(row.amountCents),
  },
  {
    key: "dueOn",
    header: "Vencimento",
    secondary: true,
    render: (row) => formatCalendarDate(row.dueOn),
  },
  {
    key: "source",
    header: "Origem",
    secondary: true,
    render: (row) => SOURCES[row.source],
  },
  {
    key: "daysOverdue",
    header: "Atraso",
    align: "right",
    render: (row) => daysLabel(row.daysOverdue),
  },
];

export function OverdueReceivables({
  receivables,
  sourceNote,
}: {
  receivables: OverdueReceivable[];
  // The spreadsheet sentence, when it goes with the overdue receivables.
  sourceNote?: string;
}) {
  return (
    <Section title="Títulos vencidos">
      {sourceNote ? (
        <p className="mb-md text-small text-muted">{sourceNote}</p>
      ) : null}
      {receivables.length === 0 ? (
        <p className="text-body text-ink">
          Nenhum título vencido. O cliente está em dia.
        </p>
      ) : (
        <DataTable
          caption="Títulos vencidos"
          columns={columns}
          rows={receivables}
          getRowKey={(row) => `${String(row.number)}-${row.installment}`}
          emptyState={{
            title: "Nenhum título vencido",
            description: "O cliente está em dia.",
          }}
        />
      )}
    </Section>
  );
}
