import { useEffect, useLayoutEffect, useState } from "react";
import type { CSSProperties } from "react";

import logoOnDark from "../assets/logo-on-dark.png";
import { openingGeometry } from "./opening-geometry";
import type { DrawingMap } from "./opening-geometry";
import { useWideScreen } from "./use-wide-screen";

// Kept apart from the session: it only says the opening already ran in this tab.
export const OPENING_SEEN_KEY = "distrilux.opening-seen";
const DURATION_MS = 2500;
// These keys would act on the sign-in form behind; they only end the opening.
const SKIP_KEYS = new Set(["Enter", " ", "Escape", "Tab"]);
// While it is on, the sign-in page plays its part of the opening (globals.css).
export const OPENING_ATTRIBUTE = "data-opening";
const VARIABLES = [
  "--opening-ball-from",
  "--opening-ring-stroke",
  "--opening-accent-stroke",
];

function shouldOpen() {
  const reduced = window.matchMedia?.(
    "(prefers-reduced-motion: reduce)",
  ).matches;
  return !reduced && sessionStorage.getItem(OPENING_SEEN_KEY) === null;
}

// Reads how the drawing of the sign-in page lands on the screen.
function readDrawing(): DrawingMap | null {
  const svg = document.querySelector<SVGSVGElement>("[data-sign-in-drawing]");
  const matrix = svg?.getScreenCTM?.();
  if (!matrix) return null;
  const inverse = matrix.inverse();
  const apply = (m: DOMMatrix, { x, y }: { x: number; y: number }) => {
    const point = new DOMPoint(x, y).matrixTransform(m);
    return { x: point.x, y: point.y };
  };
  return {
    toScreen: (point) => apply(matrix, point),
    toDrawing: (point) => apply(inverse, point),
    scale: matrix.a,
  };
}

function screenSize() {
  return { width: window.innerWidth, height: window.innerHeight };
}

// The DistriLux logo turns into the sign-in page (DESIGN.md, Motion): the D is
// sliced into the ball around its bolt, the name is drawn out into lines that
// close into the rings, and the ball grows into its place as the form comes in.
// The form is already on the page behind it, with the focus in the email field,
// so screen readers and the keyboard never wait for it.
export function OpeningSplash() {
  const [open, setOpen] = useState(shouldOpen);
  const wide = useWideScreen();
  const [geometry, setGeometry] = useState(() =>
    openingGeometry(screenSize(), wide, null),
  );

  useEffect(() => {
    if (!open) return;
    sessionStorage.setItem(OPENING_SEEN_KEY, "1");
    const close = () => setOpen(false);
    const onKeyDown = (event: KeyboardEvent) => {
      if (SKIP_KEYS.has(event.key)) event.preventDefault();
      close();
    };
    const timer = window.setTimeout(close, DURATION_MS);
    window.addEventListener("keydown", onKeyDown, { capture: true });
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("keydown", onKeyDown, { capture: true });
    };
  }, [open]);

  // Measured once, when the page behind is already laid out: the layout does
  // not change while the opening runs.
  useLayoutEffect(() => {
    if (!open) return;
    const root = document.documentElement;
    const next = openingGeometry(screenSize(), wide, readDrawing());
    // The drawn rings only start moving later, so the next frame is in time.
    const frame = window.requestAnimationFrame(() => setGeometry(next));
    root.setAttribute(OPENING_ATTRIBUTE, "");
    if (next.ball) {
      const { from, ringStroke } = next.ball;
      root.style.setProperty("--opening-ball-from", from);
      root.style.setProperty("--opening-ring-stroke", String(ringStroke));
      root.style.setProperty(
        "--opening-accent-stroke",
        String(ringStroke * 1.4),
      );
    }
    return () => {
      window.cancelAnimationFrame(frame);
      root.removeAttribute(OPENING_ATTRIBUTE);
      VARIABLES.forEach((name) => root.style.removeProperty(name));
    };
  }, [open, wide]);

  if (!open) return null;

  const { logo, strips, name, ball } = geometry;
  const image = {
    backgroundImage: `url(${logoOnDark})`,
    backgroundSize: `${logo.width}px ${logo.height}px`,
  };
  const lines = ball ? [...ball.rings, ball.accent] : [];

  return (
    <div
      data-testid="opening-splash"
      onClick={() => setOpen(false)}
      className="fixed inset-0 z-50"
    >
      {ball ? (
        <svg
          aria-hidden="true"
          focusable="false"
          className="opening-lines pointer-events-none absolute inset-0 h-full w-full overflow-visible"
        >
          {/* Each line of the name turns into its ring. */}
          <style>
            {lines
              .map(
                ({ from, to }, index) =>
                  `@keyframes opening-ring-${index}{0%{d:path("${from}");opacity:0}25%{d:path("${from}");opacity:1}100%{d:path("${to}");opacity:1}}`,
              )
              .join("")}
          </style>
          {ball.rings.map(({ from, opacity }, index) => (
            <path
              key={index}
              d={from}
              strokeOpacity={opacity}
              strokeWidth={ball.stroke}
              className="fill-none stroke-on-primary-subtle"
              style={{
                animation: `opening-ring-${index} 738ms cubic-bezier(0.5, 0, 0.2, 1) ${820 + index * 18}ms both`,
              }}
            />
          ))}
          <path
            d={ball.accent.from}
            strokeOpacity="0.8"
            strokeWidth={ball.stroke * 1.4}
            className="fill-none stroke-accent"
            style={{
              animation: `opening-ring-${ball.rings.length} 738ms cubic-bezier(0.5, 0, 0.2, 1) 861ms both`,
            }}
          />
        </svg>
      ) : null}
      {/* The client's own logo, cut from the same image. */}
      <div
        data-testid="opening-logo"
        aria-hidden="true"
        className="opening-intro absolute"
        style={{
          left: logo.left,
          top: logo.top,
          width: logo.width,
          height: logo.height,
        }}
      >
        {strips.map((strip, index) => (
          <span
            key={index}
            className="opening-strip"
            style={
              {
                ...image,
                left: strip.left,
                width: strip.width,
                backgroundPosition: `-${strip.left}px 0`,
                animationDelay: `${533 + index * 20}ms`,
                "--opening-shift": `${strip.shift}px`,
              } as CSSProperties
            }
          />
        ))}
        <span
          className="opening-name"
          style={{
            ...image,
            left: name.left,
            width: name.width,
            backgroundPosition: `-${name.left}px 0`,
          }}
        />
      </div>
      <button
        type="button"
        onClick={() => setOpen(false)}
        className="absolute right-lg bottom-lg rounded-full px-md py-sm text-body text-on-primary-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-on-primary"
      >
        Pular
      </button>
    </div>
  );
}
