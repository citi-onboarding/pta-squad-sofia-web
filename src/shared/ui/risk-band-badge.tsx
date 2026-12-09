// The churn band of S3-07, shown in the risk list and in the customer profile.
export type RiskBand = "HIGH" | "MEDIUM";

const BANDS: Record<RiskBand, { label: string; dot: string; word: string }> = {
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
};

export function RiskBandBadge({ band }: { band: RiskBand }) {
  const { label, dot, word } = BANDS[band];

  return (
    <span className="inline-flex shrink-0 items-center gap-sm">
      <span aria-hidden="true" className={`size-2 rounded-pill ${dot}`} />
      <span className={`text-label ${word}`}>{label}</span>
    </span>
  );
}
