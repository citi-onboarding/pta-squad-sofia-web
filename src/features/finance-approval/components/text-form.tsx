import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";

import { Button } from "@/shared/ui/button";
import { TextField } from "@/shared/ui/text-field";

import { checkText, MAX_TEXT } from "../lib/format";

type TextFormProps = {
  label: string;
  submitLabel: string;
  submitVariant: "primary" | "navy" | "danger";
  sending: boolean;
  // What went wrong at the API, shown under the buttons.
  failure: string | null;
  onSubmit: (text: string) => void;
  onBack: () => void;
  // Inside a dialog the form needs no box of its own.
  framed?: boolean;
};

// One text of 10 to 500 characters, checked before anything is sent.
export function TextForm({
  label,
  submitLabel,
  submitVariant,
  sending,
  failure,
  onSubmit,
  onBack,
  framed = true,
}: TextFormProps) {
  const [text, setText] = useState("");
  const [error, setError] = useState<string | undefined>();
  const field = useRef<HTMLInputElement>(null);

  useEffect(() => field.current?.focus(), []);

  function submit(event: FormEvent) {
    event.preventDefault();
    if (sending) return;
    const problem = checkText(text);
    if (problem) {
      setError(problem);
      field.current?.focus();
      return;
    }
    onSubmit(text.trim());
  }

  return (
    <form
      onSubmit={submit}
      noValidate
      className={`flex w-full flex-col gap-md ${framed ? "rounded-md border border-rule bg-surface p-md" : ""}`}
    >
      <TextField
        ref={field}
        label={label}
        autoComplete="off"
        maxLength={MAX_TEXT}
        value={text}
        error={error}
        onChange={(event) => {
          setText(event.target.value);
          setError(undefined);
        }}
      />
      {failure ? (
        <p role="alert" className="text-small text-status-error-ink">
          {failure}
        </p>
      ) : null}
      <div className="flex flex-wrap gap-sm">
        <Button type="submit" variant={submitVariant} loading={sending}>
          {submitLabel}
        </Button>
        <Button variant="secondary" onClick={onBack} disabled={sending}>
          Voltar
        </Button>
      </div>
    </form>
  );
}
