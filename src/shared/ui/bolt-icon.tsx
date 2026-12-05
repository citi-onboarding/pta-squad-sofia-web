type BoltIconProps = {
  className: string;
};

// The bolt of the DistriLux logo, in a 24 x 24 box.
export function BoltIcon({ className }: BoltIconProps) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 24 24"
      className={className}
    >
      <path d="M13.74 2 L12.26 8.09 L19.04 8.26 L8.09 22 L11.04 11.57 L4.96 11.04 Z" />
    </svg>
  );
}
