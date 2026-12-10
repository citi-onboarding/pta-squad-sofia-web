import { Link } from "react-router-dom";

import { formatRecifeDate, parseAbsolute } from "@/shared/lib/datetime";
import { Alert } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";
import { Section } from "@/shared/ui/section";

import { queueFlagSchema } from "../types/contract-proposal";
import type { QueueFlag, QueueItem } from "../types/contract-proposal";

import { proposalCustomerLabel } from "./proposal-customer-label";

const STATES: Record<QueueItem["status"], string> = {
  EXTRACTING: "Lendo o contrato",
  READY: "Pronto para conferir",
  FAILED: "Leitura falhou",
  SAVED: "Salvo",
  DISCARDED: "Descartado",
};

const QUEUE_WARNINGS: Record<QueueFlag, string> = {
  NO_CUSTOMER: "Sem cliente",
  DUPLICATE_CONTRACT: "Contrato já salvo",
  DUPLICATE_AMENDMENT: "Aditivo já salvo",
  WAITING_FOR_CONTRACT: "Aditivo aguardando o contrato",
  MISSING_FIELDS: "Campos a preencher",
  TERM_DISAGREES: "Fim e prazo em meses não batem",
};

const ROLES: Record<string, string> = {
  SELLER: "Vendedor",
  SALES_MANAGER: "Gerente comercial",
};

// Oldest upload first, whatever order the API sends.
function oldestFirst(items: QueueItem[]) {
  return [...items].sort(
    (a, b) => parseAbsolute(a.uploadedAt) - parseAbsolute(b.uploadedAt),
  );
}

type ReviewQueueProps = {
  items: QueueItem[] | undefined;
  failed: boolean;
  onRetry: () => void;
};

// "Para conferir" (S3-06): what the triage proposed and waits for review.
export function ReviewQueue({ items, failed, onRetry }: ReviewQueueProps) {
  return (
    <Section title="Para conferir">
      {failed ? (
        <Alert
          tone="error"
          title="Não foi possível carregar os contratos para conferir."
          actions={
            <Button variant="secondary" onClick={onRetry}>
              Tentar de novo
            </Button>
          }
        >
          {null}
        </Alert>
      ) : items === undefined ? null : items.length === 0 ? (
        <p className="text-body text-muted">Nenhum contrato para conferir.</p>
      ) : (
        <ul
          aria-label="Contratos para conferir"
          className="flex flex-col gap-sm"
        >
          {oldestFirst(items).map((item) => (
            <QueueEntry key={item.documentId} item={item} />
          ))}
        </ul>
      )}
    </Section>
  );
}

const isKnownFlag = (flag: string): flag is QueueFlag =>
  queueFlagSchema.safeParse(flag).success;

function QueueEntry({ item }: { item: QueueItem }) {
  const flags = item.flags.filter(isKnownFlag);
  const sender = `${item.uploadedBy.name} · ${ROLES[item.uploadedBy.role] ?? item.uploadedBy.role}`;

  return (
    <li className="flex min-w-0 flex-col gap-sm rounded-lg border border-rule bg-surface p-md tablet:flex-row tablet:items-start tablet:justify-between">
      <div className="flex min-w-0 flex-col gap-xs wrap-anywhere">
        <p className="text-body-strong text-primary">{item.fileName}</p>
        <p className="flex flex-wrap gap-x-sm text-body text-ink">
          <span className="whitespace-nowrap">
            {item.contractNumber ?? "Sem número"}
          </span>
          <span>{proposalCustomerLabel(item.customer)}</span>
        </p>
        <p className="flex flex-wrap gap-x-sm text-small text-muted">
          <span>{sender}</span>
          <span>{formatRecifeDate(item.uploadedAt)}</span>
          <span>{STATES[item.status]}</span>
        </p>
        {flags.length === 0 ? null : (
          <ul aria-label="Avisos" className="flex flex-wrap gap-xs">
            {flags.map((flag) => (
              <li
                key={flag}
                className="rounded-pill bg-accent-tint px-sm text-small text-primary"
              >
                {QUEUE_WARNINGS[flag]}
              </li>
            ))}
          </ul>
        )}
      </div>
      <Link
        to={`/contratos/conferir/${encodeURIComponent(item.documentId)}`}
        aria-label={`Conferir ${item.fileName}`}
        className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-pill bg-primary px-5 text-body-strong text-on-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        Conferir
      </Link>
    </li>
  );
}
