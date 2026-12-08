import { useId, useRef } from "react";
import type { ChangeEvent, DragEvent } from "react";

// A hint for the chooser only: the API checks the bytes.
const ACCEPT = ".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png";

type UploadAreaProps = {
  onFileSelect: (file: File) => void;
  disabled?: boolean;
};

function UploadIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-6"
    >
      <path d="M12 16V4M7 9l5-5 5 5M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" />
    </svg>
  );
}

export function UploadArea({
  onFileSelect,
  disabled = false,
}: UploadAreaProps) {
  const input = useRef<HTMLInputElement>(null);
  const id = useId();
  const callId = `${id}-call`;
  const limitsId = `${id}-limits`;

  function choose(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    // Cleared so the same file can be chosen again after a refusal.
    event.currentTarget.value = "";
    if (file && !disabled) onFileSelect(file);
  }

  function drop(event: DragEvent<HTMLButtonElement>) {
    event.preventDefault();
    const file = event.dataTransfer.files[0];
    if (file && !disabled) onFileSelect(file);
  }

  return (
    <>
      <button
        type="button"
        disabled={disabled}
        aria-labelledby={callId}
        aria-describedby={limitsId}
        onClick={() => input.current?.click()}
        onDragOver={(event) => event.preventDefault()}
        onDrop={drop}
        className="flex w-full min-w-0 flex-col items-center gap-sm rounded-2xl border-[1.5px] border-dashed border-field-border bg-surface px-md py-xl text-center transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-60"
      >
        <span
          aria-hidden="true"
          className="grid size-14 place-items-center rounded-pill bg-accent-soft text-primary"
        >
          <UploadIcon />
        </span>
        <span id={callId} className="text-body-strong text-primary">
          Arraste o documento aqui ou clique para escolher
        </span>
        <span id={limitsId} className="text-body text-muted">
          PDF, JPG ou PNG · até 10 MB e 10 páginas
        </span>
      </button>
      <input
        ref={input}
        type="file"
        accept={ACCEPT}
        hidden
        tabIndex={-1}
        onChange={choose}
      />
    </>
  );
}
