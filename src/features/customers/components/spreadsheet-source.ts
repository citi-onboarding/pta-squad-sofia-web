import { formatCalendarDate } from "@/shared/lib/datetime";

// RN-21: a legacy receivable shows where it came from and when it was exported.
export function spreadsheetSourceNote(exportedOn: string | null): string {
  return exportedOn === null
    ? "fonte: planilha · data da exportação a confirmar"
    : `fonte: planilha, exportada em ${formatCalendarDate(exportedOn)}`;
}
