// Ten wires come down, turn together, and leave to the right over the light.
const WIRES = Array.from({ length: 10 }, (_, index) => {
  const step = 17 * index;
  const radius = 70 + step;
  return `M${170 - step} 0 V280 A${radius} ${radius} 0 0 0 240 ${350 + step} H600`;
});

// The still opening composition of DESIGN.md. Its animation belongs to S2-X1.
export function SignInDrawing() {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 600 620"
      className="pointer-events-none absolute -top-12 -right-17 w-58 desktop-sm:-top-20 desktop-sm:-right-15 desktop-sm:w-7/12 desktop-sm:max-w-140"
    >
      <circle cx="300" cy="300" r="175" className="fill-accent" />
      <rect x="330" y="380" width="270" height="95" className="fill-primary" />
      {WIRES.map((path, index) => (
        <path
          key={path}
          d={path}
          strokeWidth="3"
          strokeLinecap="round"
          // On small screens, only the three inner wires remain.
          className={`fill-none stroke-on-primary-muted ${index < 3 ? "" : "hidden desktop-sm:block"}`}
        />
      ))}
    </svg>
  );
}
