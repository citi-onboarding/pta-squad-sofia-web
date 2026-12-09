import { useEffect, useRef } from "react";

import { Button } from "@/shared/ui/button";

type DiscardActionProps = {
  busy: boolean;
  confirming: boolean;
  onAsk: () => void;
  onCancel: () => void;
  onConfirm: () => void;
};

const QUESTION = "Descartar este contrato? O PDF continua na triagem.";

// Descartar asks first, on the page; the focus goes into the question and
// back to Descartar when it closes.
export function DiscardAction({
  busy,
  confirming,
  onAsk,
  onCancel,
  onConfirm,
}: DiscardActionProps) {
  const back = useRef<HTMLButtonElement>(null);
  const ask = useRef<HTMLButtonElement>(null);
  const wasConfirming = useRef(false);

  useEffect(() => {
    if (confirming) back.current?.focus();
    else if (wasConfirming.current) ask.current?.focus();
    wasConfirming.current = confirming;
  }, [confirming]);

  if (!confirming) {
    return (
      <Button ref={ask} variant="danger" disabled={busy} onClick={onAsk}>
        Descartar
      </Button>
    );
  }
  return (
    <div
      role="alertdialog"
      aria-label={QUESTION}
      className="flex w-full flex-col gap-sm rounded-lg bg-status-error-soft p-md"
    >
      <p className="text-body-strong text-primary">{QUESTION}</p>
      <div className="flex flex-wrap gap-sm">
        <Button variant="danger" disabled={busy} onClick={onConfirm}>
          Descartar
        </Button>
        <Button ref={back} variant="secondary" onClick={onCancel}>
          Voltar
        </Button>
      </div>
    </div>
  );
}
