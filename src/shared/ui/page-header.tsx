import type { ReactNode } from "react";

export type PageHeaderProps = {
  title: string;
  variant?: "entry" | "work";
  eyebrow?: string;
  description?: string;
  actions?: ReactNode;
};

const TITLE_CLASSES = {
  entry: "text-display-mobile md:text-display",
  work: "text-display-mobile md:text-title-page",
} as const;

export function PageHeader({
  title,
  variant = "work",
  eyebrow,
  description,
  actions,
}: PageHeaderProps) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-lg">
      <div className="flex min-w-0 flex-col gap-sm wrap-anywhere">
        {eyebrow ? (
          <p className="text-eyebrow text-muted uppercase">{eyebrow}</p>
        ) : null}
        <h1 className={`text-primary ${TITLE_CLASSES[variant]}`}>{title}</h1>
        {description ? (
          <p className="max-w-prose text-body text-muted">{description}</p>
        ) : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-sm">{actions}</div> : null}
    </div>
  );
}
