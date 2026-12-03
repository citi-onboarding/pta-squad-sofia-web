import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";

import { Button } from "@/shared/ui/button";
import { TextField } from "@/shared/ui/text-field";

export const REASON_MESSAGE = "Informe o motivo do cancelamento";
const MAX_REASON_LENGTH = 500;

type CancelDraftProps = {
  // Resolves when the API cancelled the draft; a rejection keeps the reason.
  onConfirm: (reason: string) => Promise<unknown>;
};

// RN-12: a draft can be cancelled, always with a reason.
export function CancelDraft({ onConfirm }: CancelDraftProps) {
  const [asking, setAsking] = useState(false);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | undefined>();
  const [sending, setSending] = useState(false);
  const field = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (asking) field.current?.focus();
  }, [asking]);

  async function confirm(event: FormEvent) {
    event.preventDefault();
    if (sending) return;
    const text = reason.trim();
    if (text === "") {
      setError(REASON_MESSAGE);
      return;
    }
    setSending(true);
    try {
      await onConfirm(text);
    } catch {
      // The editor says why.
    } finally {
      setSending(false);
    }
  }

  if (!asking) {
    return (
      <div>
        <Button variant="danger" onClick={() => setAsking(true)}>
          Cancelar rascunho
        </Button>
      </div>
    );
  }

  return (
    <form
      onSubmit={(event) => void confirm(event)}
      className="flex flex-col gap-md rounded-md border border-rule p-md"
    >
      <TextField
        ref={field}
        label="Motivo do cancelamento"
        autoComplete="off"
        maxLength={MAX_REASON_LENGTH}
        value={reason}
        error={error}
        onChange={(event) => {
          setReason(event.target.value);
          setError(undefined);
        }}
      />
      <div className="flex flex-wrap gap-sm">
        <Button type="submit" variant="danger">
          Confirmar cancelamento
        </Button>
        <Button
          variant="secondary"
          onClick={() => {
            setAsking(false);
            setReason("");
            setError(undefined);
          }}
        >
          Voltar
        </Button>
      </div>
    </form>
  );
}
