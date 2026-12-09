import { formatRecifeDate } from "@/shared/lib/datetime";
import { Section } from "@/shared/ui/section";

import type { CustomerProfile } from "../types/customer";

type Risk = NonNullable<CustomerProfile["risk"]>;

const BANDS = {
  HIGH: {
    label: "Risco alto",
    dot: "bg-status-error-dot",
    word: "text-status-error-ink",
  },
  MEDIUM: {
    label: "Risco médio",
    dot: "bg-status-attention-dot",
    word: "text-status-attention-ink",
  },
} as const;

// S3-07: why the customer may stop buying, from the latest weekly run.
export function CustomerRisk({ risk }: { risk: Risk }) {
  const { label, dot, word } = BANDS[risk.band];

  return (
    <Section title="Risco de parar de comprar">
      <div className="flex flex-col gap-sm">
        <span className="inline-flex items-center gap-sm">
          <span aria-hidden="true" className={`size-2 rounded-pill ${dot}`} />
          <span className={`text-label ${word}`}>{label}</span>
        </span>
        <ul className="flex list-disc flex-col gap-xs pl-lg text-body text-ink">
          {risk.reasons.map((reason) => (
            <li key={reason.code}>{reason.text}</li>
          ))}
        </ul>
        {risk.calculatedAt ? (
          <p className="text-caption text-muted">
            Calculado em {formatRecifeDate(risk.calculatedAt)}
          </p>
        ) : null}
      </div>
    </Section>
  );
}
