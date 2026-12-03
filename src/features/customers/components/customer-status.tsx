type Tone = "ok" | "error" | "closed" | "neutral";

const STATUSES: Record<string, { word: string; tone: Tone }> = {
  ATIVO: { word: "Ativo", tone: "ok" },
  BLOQUEADO: { word: "Bloqueado", tone: "error" },
  INATIVO: { word: "Inativo", tone: "closed" },
};

const TONE_CLASSES: Record<Tone, { dot: string; word: string; chip: string }> =
  {
    ok: {
      dot: "bg-status-ok-dot",
      word: "text-status-ok-ink",
      chip: "bg-status-ok-soft",
    },
    error: {
      dot: "bg-status-error-dot",
      word: "text-status-error-ink",
      chip: "bg-status-error-soft",
    },
    closed: {
      dot: "bg-status-closed-dot",
      word: "text-status-closed-ink",
      chip: "bg-fill",
    },
    neutral: {
      dot: "bg-status-neutral-dot",
      word: "text-status-neutral-ink",
      chip: "bg-fill",
    },
  };

type CustomerStatusProps = {
  status: string;
  // "chip" puts the dot and the word in a soft pill, next to the profile title
  // (task owner, 2026-12-04; DESIGN.md keeps status out of pills).
  variant?: "dot" | "chip";
};

// Always a word with the color, never color alone (DESIGN.md).
export function CustomerStatus({
  status,
  variant = "dot",
}: CustomerStatusProps) {
  const { word, tone } = STATUSES[status] ?? { word: status, tone: "neutral" };
  const classes = TONE_CLASSES[tone];
  const shape =
    variant === "chip" ? `rounded-pill px-2.5 py-xs ${classes.chip}` : "";

  return (
    <span className={`inline-flex items-center gap-xs text-label ${shape}`}>
      <span
        aria-hidden="true"
        className={`size-2 rounded-pill ${classes.dot}`}
      />
      <span className={classes.word}>{word}</span>
    </span>
  );
}
