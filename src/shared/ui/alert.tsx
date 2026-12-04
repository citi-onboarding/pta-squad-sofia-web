import type { ReactNode } from "react";

export type AlertProps = {
  tone: "attention" | "error" | "ok" | "info";
  title: string;
  children: ReactNode;
  actions?: ReactNode;
  // Another icon than the tone's, when it says more.
  icon?: "clock";
};

const WARNING_PATH =
  "M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0zM12 9v4M12 17h.01";

// The icon drawn and the name it carries come from the same place.
const ICONS = {
  warning: WARNING_PATH,
  check: "M20 6 9 17l-5-5",
  info: "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM12 11v5M12 8h.01",
  clock: "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM12 6v6l4 2",
} as const;

const TONES = {
  attention: {
    role: "status",
    colors: "bg-accent-tint text-primary",
    icon: "warning",
  },
  error: {
    role: "alert",
    colors: "bg-status-error-soft text-status-error-alert-ink",
    icon: "warning",
  },
  ok: {
    role: "status",
    colors: "bg-status-ok-soft text-status-ok-alert-ink",
    icon: "check",
  },
  info: {
    role: "status",
    colors: "bg-status-info-soft text-status-info-alert-ink",
    icon: "info",
  },
} as const;

export function Alert({ tone, title, children, actions, icon }: AlertProps) {
  const { role, colors, icon: toneIcon } = TONES[tone];
  const shape = icon ?? toneIcon;

  return (
    <div
      role={role}
      data-tone={tone}
      className={`flex items-start gap-3 rounded-lg px-4.5 py-md ${colors}`}
    >
      <svg
        data-icon={shape}
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="mt-px size-5 shrink-0"
      >
        <path d={ICONS[shape]} />
      </svg>
      <div className="flex min-w-0 flex-col gap-xs wrap-anywhere">
        <p className="text-body-strong">{title}</p>
        {children == null ? null : (
          <div className="max-w-prose text-body">{children}</div>
        )}
        {actions ? (
          <div className="mt-sm flex flex-wrap gap-sm">{actions}</div>
        ) : null}
      </div>
    </div>
  );
}
