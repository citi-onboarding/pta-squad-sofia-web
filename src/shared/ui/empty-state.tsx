import type { ReactNode } from "react";

export type EmptyStateProps = {
  title: string;
  description: string;
  action?: ReactNode;
};

export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-start gap-sm border-t border-rule py-lg wrap-anywhere">
      <p className="font-display text-title text-primary">{title}</p>
      <p className="max-w-prose text-body text-muted">{description}</p>
      {action}
    </div>
  );
}
