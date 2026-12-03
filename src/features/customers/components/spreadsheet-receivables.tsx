import { formatCalendarDate } from "@/shared/lib/datetime";
import { formatCents } from "@/shared/lib/money";
import { DataTable } from "@/shared/ui/data-table";
import type { DataTableColumn } from "@/shared/ui/data-table";
import { Section } from "@/shared/ui/section";
import { Tag } from "@/shared/ui/tag";

import type { SpreadsheetReceivable } from "../types/customer";

const STATUSES: Record<string, string> = {
  PAGO: "Pago",
  EM_ABERTO: "Em aberto",
  VENCIDO: "Vencido",
  ESTORNADO: "Estornado",
};

const columns: DataTableColumn<SpreadsheetReceivable>[] = [
  { key: "number", header: "Título", render: (row) => String(row.number) },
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
    key: "status",
    header: "Status",
    render: (row) => STATUSES[row.status] ?? row.status,
  },
  {
    key: "source",
    header: "Fonte",
    secondary: true,
    render: () => <Tag>fonte: planilha</Tag>,
  },
];

export function SpreadsheetReceivables({
  receivables,
  sourceNote,
}: {
  receivables: SpreadsheetReceivable[];
  sourceNote: string;
}) {
  return (
    <Section title="Títulos antigos">
      <p className="mb-md text-small text-muted">{sourceNote}</p>
      <DataTable
        caption="Títulos antigos"
        columns={columns}
        rows={receivables}
        getRowKey={(row) => `${String(row.number)}-${row.installment}`}
        emptyState={{
          title: "Nenhum título antigo",
          description: "Este cliente não tem títulos da planilha.",
        }}
      />
    </Section>
  );
}
