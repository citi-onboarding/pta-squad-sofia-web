import { useId } from "react";
import type { ComponentProps, MouseEvent } from "react";

export type ButtonProps = ComponentProps<"button"> & {
  variant?: "primary" | "navy" | "secondary" | "danger";
  size?: "default" | "large";
  loading?: boolean;
  disabledReason?: string;
};

const VARIANT_CLASSES = {
  primary: "bg-accent text-primary hover:bg-accent-hover",
  navy: "bg-primary text-on-primary hover:bg-primary-hover",
  secondary: "bg-fill text-primary hover:bg-rule",
  danger: "bg-transparent text-status-error-ink hover:bg-status-error-soft",
} as const;

const SIZE_CLASSES = {
  default: "min-h-11 px-5",
  large: "min-h-14 px-7",
} as const;

export function Button({
  variant = "secondary",
  size = "default",
  type = "button",
  loading = false,
  disabled = false,
  disabledReason,
  className = "",
  onClick,
  "aria-describedby": describedBy,
  ...props
}: ButtonProps) {
  const reasonId = useId();
  const reason = disabled ? disabledReason : undefined;
  // A blocked button keeps the focus, so that the reason or the progress can be read.
  const isBlocked = loading || reason !== undefined;

  function handleClick(event: MouseEvent<HTMLButtonElement>) {
    if (isBlocked) {
      event.preventDefault();
      return;
    }

    onClick?.(event);
  }

  const colors = disabled
    ? "cursor-not-allowed bg-fill text-disabled-ink"
    : VARIANT_CLASSES[variant];
  const press = disabled || loading ? "" : "active:scale-97";

  return (
    <>
      <button
        {...props}
        type={type}
        disabled={disabled && !isBlocked}
        aria-disabled={isBlocked || undefined}
        aria-busy={loading || undefined}
        aria-describedby={
          [describedBy, reason && reasonId].filter(Boolean).join(" ") ||
          undefined
        }
        className={`inline-flex max-w-full items-center justify-center gap-sm rounded-pill text-body-strong wrap-anywhere transition duration-press ease-press focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${SIZE_CLASSES[size]} ${colors} ${press} ${className}`}
        onClick={handleClick}
      />
      {reason ? (
        <span id={reasonId} className="text-small wrap-anywhere text-muted">
          {reason}
        </span>
      ) : null}
    </>
  );
}
