import { formatRecifeDayTime } from "@/shared/lib/datetime";
import type { OrderStatusDisplay } from "@/shared/ui/order-status";
import { StatusBadge } from "@/shared/ui/status-badge";

import { errorLabel } from "./error-label";

type Run = {
  status: string;
  startedAt: string;
  finishedAt: string | null;
  errorMessage: string | null;
};

// The start, with the end below it.
export function When({ run }: { run: Run }) {
  return (
    <span className="flex flex-col">
      <span className="whitespace-nowrap">
        {formatRecifeDayTime(run.startedAt)}
      </span>
      <span className="text-small font-normal text-muted">
        {run.finishedAt
          ? `até ${formatRecifeDayTime(run.finishedAt)}`
          : "sem fim registrado"}
      </span>
    </span>
  );
}

function display({ status, errorMessage }: Run): OrderStatusDisplay {
  switch (status) {
    case "SUCCEEDED":
      return { label: "OK", tone: "ok" };
    case "FAILED":
      return {
        label: errorMessage ? `Falhou · ${errorLabel(errorMessage)}` : "Falhou",
        tone: "error",
      };
    case "RUNNING":
      return { label: "Em andamento", tone: "info" };
    case "SKIPPED":
      return { label: "Pulada", tone: "neutral" };
    default:
      return { label: status, tone: "neutral" };
  }
}

export function Situation({ run }: { run: Run }) {
  return <StatusBadge display={display(run)} />;
}
