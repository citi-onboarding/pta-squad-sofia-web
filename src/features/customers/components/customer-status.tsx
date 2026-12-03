type Tone = "ok" | "error" | "closed" | "neutral";

const STATUSES: Record<string, { word: string; tone: Tone }> = {
  ATIVO: { word: "Ativo", tone: "ok" },
  BLOQUEADO: { word: "Bloqueado", tone: "error" },
  INATIVO: { word: "Inativo", tone: "closed" },
};

const TONE_CLASSES: Record<Tone, { dot: string; word: string }> = {
  ok: { dot: "bg-status-ok-dot", word: "text-status-ok-ink" },
  error: { dot: "bg-status-error-dot", word: "text-status-error-ink" },
  closed: { dot: "bg-status-closed-dot", word: "text-status-closed-ink" },
  neutral: { dot: "bg-status-neutral-dot", word: "text-status-neutral-ink" },
};

// Always a dot and a word, never color alone and never in a pill (DESIGN.md).
export function CustomerStatus({ status }: { status: string }) {
  const { word, tone } = STATUSES[status] ?? { word: status, tone: "neutral" };
  const classes = TONE_CLASSES[tone];

  return (
    <span className="inline-flex items-center gap-xs text-label">
      <span
        aria-hidden="true"
        className={`size-2 rounded-pill ${classes.dot}`}
      />
      <span className={classes.word}>{word}</span>
    </span>
  );
}
