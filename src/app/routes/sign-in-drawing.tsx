import { useId } from "react";
import type { CSSProperties } from "react";

import { CHARGE_WAVE, LIGHT_BARS, ORANGE_BARS } from "./sign-in-drawing-data";
import {
  BOLT_POINTS,
  accentRing,
  chargeLevel,
  rings,
} from "./sign-in-geometry";

type SignInDrawingProps = {
  // Whether each field has something typed.
  email: boolean;
  password: boolean;
  // A computer shows the whole ball; a phone crops it into the top band.
  wide: boolean;
  // Height of the email field, in the drawing's units, for the line that runs to it.
  leadY: number | null;
};

const IDLE_LINE = "stroke-on-primary-subtle/45";

// A ring's shape is also set as the CSS property `d`, so a change of phase moves.
function ringStyle(d: string) {
  return { d: `path("${d}")` } as CSSProperties;
}

function barDelay(index: number) {
  return { "--bar-delay": `${615 + index * 11.5}ms` } as CSSProperties;
}

// The ball of the sign-in page (DESIGN.md, opening composition): orange bars on
// top, light lines below, the client's bolt cut out in the middle, and rings
// around it. Each field fills half of the bolt and moves one family of rings.
export function SignInDrawing({
  email,
  password,
  wide,
  leadY,
}: SignInDrawingProps) {
  const clipId = `bolt-${useId().replace(/:/g, "")}`;
  const half = email !== password;
  const accent = accentRing(email, password);

  return (
    <svg
      data-sign-in-drawing
      aria-hidden="true"
      focusable="false"
      viewBox={wide ? "0 0 900 900" : "-83 34 700 700"}
      preserveAspectRatio={wide ? "xMinYMid slice" : "xMidYMid slice"}
      className="absolute inset-0 h-full w-full"
    >
      <g className="sign-in-ball">
        {rings(email, password).map((ring, index) => (
          <path
            key={index}
            d={ring.d}
            style={ringStyle(ring.d)}
            strokeOpacity={ring.opacity}
            strokeWidth="1"
            className="sign-in-ring fill-none stroke-on-primary-subtle"
          />
        ))}
        <path
          d={accent}
          style={ringStyle(accent)}
          strokeOpacity="0.8"
          strokeWidth="1.4"
          className="sign-in-ring sign-in-ring-accent fill-none stroke-accent"
        />
        <circle cx="330" cy="420" r="165" className="fill-primary" />
        <g className="fill-accent">
          {ORANGE_BARS.map(([x, y, width, height], index) => (
            <rect
              key={x}
              x={x}
              y={y}
              width={width}
              height={height}
              rx="1.2"
              className="sign-in-bar sign-in-bar-top"
              style={barDelay(index)}
            />
          ))}
        </g>
        <g className="fill-on-primary-muted">
          {LIGHT_BARS.map(([x, y, width, height], index) => (
            <rect
              key={x}
              x={x}
              y={y}
              width={width}
              height={height}
              rx="1.2"
              className="sign-in-bar sign-in-bar-bottom"
              style={barDelay(index)}
            />
          ))}
        </g>
        {/* The bolt is cut out with a navy edge around it. */}
        <polygon
          points={BOLT_POINTS}
          strokeWidth="10.5"
          strokeLinejoin="round"
          className="fill-primary stroke-primary"
        />
        <clipPath id={clipId}>
          <polygon points={BOLT_POINTS} />
        </clipPath>
        <g clipPath={`url(#${clipId})`}>
          <rect
            x="255"
            y="310"
            width="150"
            height="205"
            className="sign-in-charge fill-accent"
          />
          <g
            data-testid="sign-in-charge"
            className="sign-in-level"
            style={{
              transform: `translateY(${chargeLevel(email, password)}px)`,
            }}
          >
            <path
              d={CHARGE_WAVE}
              className="sign-in-wave fill-accent"
              style={{ animationPlayState: half ? "running" : "paused" }}
            />
          </g>
        </g>
      </g>
      {leadY === null ? null : (
        <path
          data-testid="sign-in-lead"
          d={`M558,420 C640,420 680,${leadY.toFixed(1)} 760,${leadY.toFixed(1)} L2000,${leadY.toFixed(1)}`}
          strokeWidth="2"
          className={`sign-in-lead fill-none transition-colors duration-500 ease-base ${email ? "stroke-accent" : IDLE_LINE}`}
        />
      )}
    </svg>
  );
}
