import {
  BOLT_CENTER,
  BOLT_HEIGHT,
  LOGO_BOLT_CENTER,
  LOGO_BOLT_HEIGHT,
  RING_COUNT,
  pathOf,
  ringPhases,
  ringPoints,
} from "./sign-in-geometry";

type Point = { x: number; y: number };

// How the drawing's units land on the screen, read from the drawing itself.
export type DrawingMap = {
  toScreen: (point: Point) => Point;
  toDrawing: (point: Point) => Point;
  // Screen pixels per drawing unit.
  scale: number;
};

// The logo image is 720 x 150. Parts of it, in image pixels.
const LOGO_WIDTH = 720;
const LOGO_HEIGHT = 150;
const MARK_WIDTH = 166;
const NAME = { left: 185, right: 716, top: 26, bottom: 125 };
const BASE = { left: 4, right: 72, y: 128 };
export const STRIP_COUNT = 14;
const POINTS = 140;

// A straight line drawn with the same 140 points as a ring: the ring flattened,
// so one can turn into the other.
function linePath(left: number, right: number, y: number) {
  const middle = (left + right) / 2;
  const half = (right - left) / 2;
  return pathOf(
    Array.from({ length: POINTS }, (_, step) => {
      const angle = (2 * Math.PI * step) / POINTS;
      return {
        x: middle + half * Math.cos(angle),
        y: y + 0.4 * Math.sin(angle),
      };
    }),
  );
}

// The opening starts with the whole logo in the middle of the screen. The D
// becomes the ball where the logo's bolt is, the name becomes the rings, and the
// ball then grows into its place on the page.
export function openingGeometry(
  screen: { width: number; height: number },
  wide: boolean,
  map: DrawingMap | null,
) {
  const width = wide
    ? Math.min(1008, screen.width * 0.7)
    : Math.min(600, screen.width * 0.87);
  const px = width / LOGO_WIDTH;
  const height = LOGO_HEIGHT * px;
  const logo = {
    left: (screen.width - width) / 2,
    top: (screen.height - height) / 2,
    width,
    height,
  };
  const at = (x: number, y: number) => ({
    x: logo.left + x * px,
    y: logo.top + y * px,
  });

  const strips = Array.from({ length: STRIP_COUNT }, (_, index) => {
    const stripWidth = (MARK_WIDTH * px) / STRIP_COUNT;
    return {
      left: index * stripWidth,
      width: stripWidth + 0.6,
      // Odd strips go up and even ones down, as the rings weave.
      shift: (index % 2 ? -8 : 8) * (px / 1.4),
    };
  });
  const name = { left: MARK_WIDTH * px, width: width - MARK_WIDTH * px };

  if (!map) return { logo, strips, name, ball: null };

  // The ball starts small, on the logo's bolt, and grows into its place.
  const bolt = at(LOGO_BOLT_CENTER.x, LOGO_BOLT_CENTER.y);
  const start = map.toDrawing(bolt);
  const shrink = (LOGO_BOLT_HEIGHT * px) / (BOLT_HEIGHT * map.scale);
  const shift = { x: start.x - BOLT_CENTER.x, y: start.y - BOLT_CENTER.y };
  const onScreen = ({ x, y }: Point) =>
    map.toScreen({
      x: BOLT_CENTER.x + shift.x + shrink * (x - BOLT_CENTER.x),
      y: BOLT_CENTER.y + shift.y + shrink * (y - BOLT_CENTER.y),
    });
  const ringOnScreen = (index: number, phase: number) =>
    pathOf(ringPoints(index, phase).map(onScreen));

  const { odd, even } = ringPhases(false, false);
  const left = at(NAME.left, 0).x;
  const right = at(NAME.right, 0).x;
  const rings = Array.from({ length: RING_COUNT }, (_, index) => {
    const y = at(
      0,
      NAME.top + ((NAME.bottom - NAME.top) * index) / (RING_COUNT - 1),
    ).y;
    return {
      from: linePath(left, right, y),
      to: ringOnScreen(index, index % 2 ? odd : even),
      opacity: 0.42 - index * 0.018,
    };
  });
  const base = at(BASE.left, BASE.y);
  const accent = {
    from: linePath(base.x, at(BASE.right, 0).x, base.y),
    to: ringOnScreen(1, odd),
  };
  // The drawn rings keep the width the real ones have while still small.
  const stroke = Math.max(0.6, map.scale * shrink);

  return {
    logo,
    strips,
    name,
    ball: {
      from: `translate(${shift.x.toFixed(1)}px, ${shift.y.toFixed(1)}px) scale(${shrink.toFixed(3)})`,
      rings,
      accent,
      stroke,
      // The same width in the drawing's units, for the real rings.
      ringStroke: stroke / (map.scale * shrink),
    },
  };
}

export type OpeningGeometry = ReturnType<typeof openingGeometry>;
