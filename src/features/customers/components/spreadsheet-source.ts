import { formatCalendarDate } from "@/shared/lib/datetime";

// RN-21: a legacy receivable shows where it came from and when it was exported.
export function spreadsheetSourceNote(exportedOn: string | null): string {
  return exportedOn === null
    ? "fonte: planilha · data da exportação a confirmar"
    : `fonte: planilha, exportada em ${formatCalendarDate(exportedOn)}`;
}

// PM decision, 2026-12-02: the sentence goes with "Títulos antigos"; without
// that section, with the overdue receivables if one came from the spreadsheet;
// otherwise nowhere.
export function sourceNotePlace({
  oldReceivables,
  overdueSources,
}: {
  oldReceivables: number;
  overdueSources: readonly string[];
}): "old" | "overdue" | null {
  if (oldReceivables > 0) return "old";
  return overdueSources.includes("SPREADSHEET") ? "overdue" : null;
}
