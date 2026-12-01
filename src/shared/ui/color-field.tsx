import type { ReactNode } from "react";

export type ColorFieldProps = {
  label: string;
  value: string;
  children?: ReactNode;
};

export function ColorField({ label, value, children }: ColorFieldProps) {
  return (
    <div className="@container">
      <div className="relative overflow-hidden rounded-xl bg-primary p-xl text-on-primary">
        <span
          aria-hidden="true"
          className="absolute -top-10 -right-10 size-24 rounded-pill bg-accent @2xl:-top-14 @2xl:-right-14 @2xl:size-40"
        />
        <p className="relative text-eyebrow text-on-primary-subtle uppercase">
          {label}
        </p>
        <p className="relative mt-sm text-search font-semibold whitespace-nowrap tabular-nums @md:text-figure @2xl:text-figure-lg">
          {value}
        </p>
        {children}
      </div>
    </div>
  );
}
