import { useId } from "react";
import type { ComponentProps } from "react";

export type SelectFieldProps = ComponentProps<"select"> & {
  label: string;
  helpText?: string;
  error?: string;
};

export function SelectField({
  label,
  helpText,
  error,
  id,
  className = "",
  children,
  ...props
}: SelectFieldProps) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;
  const helpId = `${fieldId}-help`;
  const errorId = `${fieldId}-error`;
  const descriptions = [helpText && helpId, error && errorId].filter(Boolean);

  return (
    <div className="flex min-w-0 flex-col gap-sm wrap-anywhere">
      <label htmlFor={fieldId} className="text-label text-primary">
        {label}
      </label>
      <select
        {...props}
        id={fieldId}
        aria-invalid={error ? true : undefined}
        aria-describedby={descriptions.join(" ") || undefined}
        className={`h-12.5 w-full rounded-md border bg-surface px-md text-base text-primary outline-hidden transition duration-quick ease-quick focus:shadow-focus-ring disabled:cursor-not-allowed disabled:bg-fill disabled:text-disabled-ink tablet:text-body ${error ? "border-status-error-ink" : "border-field-border focus:border-primary"} ${className}`}
      >
        {children}
      </select>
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
