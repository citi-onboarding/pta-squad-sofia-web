import { formatCalendarDate } from "@/shared/lib/datetime";
import { formatCents } from "@/shared/lib/money";
import { DataTable } from "@/shared/ui/data-table";
import type { DataTableColumn } from "@/shared/ui/data-table";
import { Section } from "@/shared/ui/section";

import type { OverdueReceivable } from "../types/customer";

const SOURCES: Record<OverdueReceivable["source"], string> = {
  ERP: "ERP",
  SPREADSHEET: "planilha",
};

function daysLabel(days: number) {
  return days === 1 ? "1 dia" : `${String(days)} dias`;
}

const columns: DataTableColumn<OverdueReceivable>[] = [
  { key: "number", header: "Título", render: (row) => String(row.number) },
  { key: "installment", header: "Parcela", render: (row) => row.installment },
  {
    key: "amount",
    header: "Valor",
    align: "right",
    render: (row) => formatCents(row.amountCents),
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
