import { useState } from "react";

import { formatCount } from "@/shared/lib/count";
import { StatusBadge } from "@/shared/ui/status-badge";

import type { Destination, LoadRow } from "../types/history-load";
import { reasonLabel } from "./reason-label";

export function DestinationBadge({
  destination,
}: {
  destination: Destination;
}) {
  return (
    <StatusBadge
      display={
        destination === "PENDING"
          ? { label: "Pendente", tone: "attention" }
          : { label: "Descartada", tone: "closed" }
      }
    />
  );
}

function cell(value: unknown) {
  if (value === null || value === "") return "(vazio)";
  return typeof value === "object" ? JSON.stringify(value) : String(value);
}

export function LoadRowItem({ row }: { row: LoadRow }) {
  const [open, setOpen] = useState(false);
  const line = `linha ${formatCount(row.rowPosition)}`;
  const action = open ? "Fechar" : "Ver linha original";

  return (
    <li className="flex flex-col gap-sm border-b border-rule py-md">
      <div className="flex flex-wrap items-start justify-between gap-sm">
        <div className="flex min-w-0 flex-col gap-xs wrap-anywhere">
          <p className="text-body text-primary">{reasonLabel(row.reason)}</p>
          <div className="flex flex-wrap items-center gap-md">
            <span className="text-small text-muted">{line}</span>
            <DestinationBadge destination={row.destination} />
          </div>
        </div>
        <button
          type="button"
          aria-expanded={open}
          aria-label={`${action} (${line})`}
          className="min-h-11 rounded-pill px-md text-label text-primary hover:bg-fill-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          onClick={() => setOpen(!open)}
        >
          {action}
        </button>
      </div>
      {open ? (
        <div className="rounded-xl border border-rule bg-surface p-md font-mono text-small wrap-anywhere text-ink">
          {Object.entries(row.originalRow).map(([column, value]) => (
            <p key={column}>
              {column}: {cell(value)}
            </p>
          ))}
        </div>
      ) : null}
    </li>
  );
}
