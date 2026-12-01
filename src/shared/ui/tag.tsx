import type { ReactNode } from "react";

export type TagProps = {
  children: ReactNode;
};

export function Tag({ children }: TagProps) {
  return (
    <span className="inline-block rounded-pill bg-fill-subtle px-2.5 py-xs text-tag text-ink">
      {children}
    </span>
  );
}
