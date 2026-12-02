import { formatCents } from "@/shared/lib/money";
import { ColorField } from "@/shared/ui/color-field";

type CreditSummaryProps = {
  // As the API computed it (RN-01); the screen never recomputes it.
  availableCreditCents: number;
};

export function CreditSummary({ availableCreditCents }: CreditSummaryProps) {
  const overLimit = availableCreditCents < 0;

  return (
    <div className="flex flex-col items-start gap-sm">
      <div className="w-full">
        <ColorField
          label="Limite disponível"
          value={formatCents(availableCreditCents)}
        />
      </div>
      {/* Outside the navy field: red text on navy would fail AA contrast. */}
      {overLimit ? (
        <span className="inline-block rounded-pill bg-status-error-soft px-2.5 py-xs text-tag text-status-error-alert-ink">
          Acima do limite
        </span>
      ) : null}
    </div>
  );
}
