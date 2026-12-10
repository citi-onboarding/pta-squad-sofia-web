import { useId } from "react";

import { countOf, formatCount } from "@/shared/lib/count";
import { formatCents } from "@/shared/lib/money";
import { StatusBadge } from "@/shared/ui/status-badge";

import { ROW_LIMIT } from "../types/history-load";
import type { HistoryLoad, LoadFile } from "../types/history-load";
import type { LoadFilter } from "./load-filters";
import { DestinationBadge, LoadRowItem } from "./load-row";
import { reasonLabel, ruleLabel, ruleOrder } from "./reason-label";

// The rules of the load apply to the titles only (S2-04).
const TITLES_FILE = "titulos.csv";

// The prototype's document icon, in its box.
function FileIcon() {
  return (
    <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-md border border-rule bg-surface text-primary">
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="size-5"
      >
        <path d="M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8zM14 3v5h5M9 13h6M9 17h6" />
      </svg>
    </span>
  );
}

function Counts({ file }: { file: LoadFile }) {
  const counts = [
    ["Lidas", file.rows],
    ["Carregadas", file.loaded],
    ["Descartadas", file.discarded],
    ["Pendentes", file.pending],
  ] as const;

  return (
    <dl className="grid gap-lg tablet:grid-cols-4">
      {counts.map(([label, value]) => {
        const pending = label === "Pendentes";
        return (
          <div
            key={label}
            className={`flex flex-col gap-sm pt-sm ${pending ? "border-t-2 border-accent" : "border-t border-rule"}`}
          >
            <dt
              className={`text-eyebrow ${pending ? "text-status-attention-ink" : "text-muted"}`}
            >
              {label}
            </dt>
            <dd
              className={`text-title tabular-nums ${pending ? "text-status-attention-ink" : "text-primary"}`}
            >
              {formatCount(value)}
            </dd>
            {label === "Carregadas" ? (
              <dd className="text-small text-muted">
                {countOf(file.corrected, "corrigida", "corrigidas")}
              </dd>
            ) : null}
          </div>
        );
      })}
    </dl>
  );
}

function RuleImpacts({ impacts }: { impacts: HistoryLoad["ruleImpacts"] }) {
  return (
    <ul aria-label="Regras aplicadas" className="flex flex-col gap-sm">
      {Object.entries(impacts)
        .sort(([a], [b]) => ruleOrder(a) - ruleOrder(b))
        .map(([rule, { rows, cents }]) => (
          <li key={rule} className="flex flex-wrap justify-between gap-sm">
            <span className="min-w-0 wrap-anywhere">{ruleLabel(rule)}</span>
            <span className="text-body-strong text-primary tabular-nums">
              {countOf(rows, "linha", "linhas")} · {formatCents(cents)}
            </span>
          </li>
        ))}
    </ul>
  );
}

type FileBlockProps = {
  file: LoadFile;
  load: HistoryLoad;
  destination: LoadFilter["destination"];
};

export function FileBlock({ file, load, destination }: FileBlockProps) {
  const titleId = useId();
  const shown = (item: { file: string; destination: string }) =>
    item.file === file.file &&
    (destination === "ALL" || item.destination === destination);
  const reasons = load.reasons.filter(shown);
  const rows = load.rows.filter(shown);
  const leftOut =
    file.discarded + file.pending > 0 &&
    !load.rows.some((row) => row.file === file.file);
  const adds = file.rows === file.loaded + file.discarded + file.pending;

  return (
    <section
      aria-labelledby={titleId}
      className="flex min-w-0 flex-col gap-md border-t-2 border-primary pt-5"
    >
      <header className="flex flex-wrap items-center justify-between gap-sm">
        <div className="flex min-w-0 items-center gap-md">
          <FileIcon />
          <h2 id={titleId} className="text-title wrap-anywhere text-primary">
            {file.file}
          </h2>
        </div>
        {adds ? (
          <StatusBadge display={{ label: "Confere", tone: "ok" }} />
        ) : null}
      </header>
      <Counts file={file} />
      {reasons.length > 0 ? (
        <>
          <h3 className="text-body-strong text-primary">Motivos</h3>
          <ul aria-label={`Motivos de ${file.file}`}>
            {reasons.map((group) => (
              <li
                key={`${group.destination} ${group.reason ?? ""}`}
                className="flex flex-wrap items-center gap-md border-b border-rule py-sm"
              >
                <DestinationBadge destination={group.destination} />
                <span className="min-w-0 flex-1 text-body wrap-anywhere text-ink">
                  {reasonLabel(group.reason)}
                </span>
                <span className="text-body-strong text-primary tabular-nums">
                  {formatCount(group.count)}
                </span>
              </li>
            ))}
          </ul>
        </>
      ) : null}
      <h3 className="text-body-strong text-primary">Linhas</h3>
      {rows.length > 0 ? (
        <ul aria-label={`Linhas de ${file.file}`}>
          {rows.map((row) => (
            <LoadRowItem key={row.rowPosition} row={row} />
          ))}
        </ul>
      ) : (
        <p className="text-small text-muted">
          {leftOut
            ? `As linhas deste arquivo ficaram fora das ${String(ROW_LIMIT)} primeiras.`
            : "Nenhuma linha neste filtro."}
        </p>
      )}
      <details className="text-body text-ink">
        <summary className="min-h-11 cursor-pointer py-sm text-label text-primary">
          Correções e descartes
        </summary>
        <div className="flex flex-col gap-sm pt-sm">
          <p>
            {countOf(file.corrected, "linha corrigida", "linhas corrigidas")} ·{" "}
            {countOf(file.discarded, "descartada", "descartadas")}
          </p>
          {file.file === TITLES_FILE ? (
            <RuleImpacts impacts={load.ruleImpacts} />
          ) : null}
        </div>
      </details>
    </section>
  );
}
