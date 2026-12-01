import { useId } from "react";
import type { ReactNode } from "react";

export type SectionProps = {
  title: string;
  children: ReactNode;
  action?: ReactNode;
};

export function Section({ title, children, action }: SectionProps) {
  const titleId = useId();

  return (
    <section
      aria-labelledby={titleId}
      className="border-t-2 border-primary pt-md"
    >
      <div className="mb-md flex flex-wrap items-baseline justify-between gap-md">
        <h2 id={titleId} className="text-title wrap-anywhere text-primary">
          {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}
