import { useId } from "react";
import type { ComponentProps, ReactNode } from "react";

export type TextFieldProps = Omit<ComponentProps<"input">, "aria-invalid"> & {
  label: string;
  helpText?: string;
  error?: string;
  // A button inside the field, such as the one that shows a password.
  action?: ReactNode;
};

const STATE_CLASSES = {
  editable: "bg-surface text-primary",
  disabled: "cursor-not-allowed bg-fill text-disabled-ink",
} as const;

export function TextField({
  label,
  helpText,
  error,
  action,
  id,
  className = "",
  "aria-describedby": describedBy,
  ...props
}: TextFieldProps) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;
  const helpId = `${fieldId}-help`;
  const errorId = `${fieldId}-error`;
  const state = props.disabled ? "disabled" : "editable";
  const descriptions = [
    describedBy,
    helpText && helpId,
    error && errorId,
  ].filter(Boolean);

  const input = (
    <input
      {...props}
      id={fieldId}
      aria-invalid={error ? true : undefined}
      aria-describedby={descriptions.join(" ") || undefined}
      className={`h-12.5 w-full rounded-md border px-md text-base outline-hidden ${STATE_CLASSES[state]} transition duration-quick ease-quick focus:shadow-focus-ring tablet:text-body ${error ? "border-status-error-ink" : "border-field-border focus:border-primary"} ${action ? "pr-24" : ""} ${className}`}
    />
  );

  return (
    <div className="flex min-w-0 flex-col gap-sm wrap-anywhere">
      <label htmlFor={fieldId} className="text-label text-primary">
        {label}
      </label>
      {action ? (
        <div className="relative">
          {input}
          <div className="absolute top-0.75 right-0.75 flex">{action}</div>
        </div>
      ) : (
        input
      )}
      {helpText ? (
        <p id={helpId} className="text-small text-muted">
          {helpText}
        </p>
      ) : null}
      <div aria-live="polite" className="empty:hidden">
        {error ? (
          <p id={errorId} className="text-small text-status-error-ink">
            {error}
          </p>
        ) : null}
      </div>
    </div>
  );
}
