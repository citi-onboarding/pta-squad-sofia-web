import { StatusBadge } from "@/shared/ui/status-badge";

import { formatDay } from "../lib/format";

// "● Aguardando financeiro · decisão esperada até 09/12"
export function AwaitingFinance({
  decisionDueAt,
}: {
  decisionDueAt: string | null;
}) {
  return (
    <p className="flex flex-wrap items-center gap-sm">
      <StatusBadge status="AWAITING_FINANCE" />
      {decisionDueAt ? (
        <span className="text-label">
          · decisão esperada até {formatDay(decisionDueAt)}
        </span>
      ) : null}
    </p>
  );
}
