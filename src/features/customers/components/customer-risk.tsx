import { formatRecifeDate } from "@/shared/lib/datetime";
import { RiskBandBadge } from "@/shared/ui/risk-band-badge";
import { Section } from "@/shared/ui/section";

import type { CustomerProfile } from "../types/customer";

type Risk = NonNullable<CustomerProfile["risk"]>;

// S3-07: why the customer may stop buying, from the latest weekly run.
export function CustomerRisk({ risk }: { risk: Risk }) {
  return (
    <Section title="Risco de parar de comprar">
      <div className="flex flex-col gap-sm">
        <RiskBandBadge band={risk.band} />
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
