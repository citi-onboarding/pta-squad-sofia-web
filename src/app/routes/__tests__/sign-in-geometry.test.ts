import { describe, expect, it } from "vitest";

import { openingGeometry } from "../opening-geometry";
import {
  BOLT_POINTS,
  RING_COUNT,
  chargeLevel,
  ringPhases,
  rings,
} from "../sign-in-geometry";

const points = BOLT_POINTS.split(" ").map((pair) =>
  pair.split(",").map(Number),
);

describe("sign-in drawing", () => {
  it("draws the bolt of the client's logo, with its six corners, in the ball", () => {
    expect(points).toHaveLength(6);
    const ys = points.map(([, y]) => y);
    expect(Math.min(...ys)).toBeCloseTo(315, 0);
    expect(Math.max(...ys)).toBeCloseTo(510, 0);
    // The top tip leans right and the bottom tip left, as in the logo.
    expect(points[0][0]).toBeGreaterThan(points[3][0]);
  });

  it("fills half of the bolt per field, whatever is typed", () => {
    const empty = chargeLevel(false, false);
    const email = chargeLevel(true, false);
    const password = chargeLevel(false, true);
    const both = chargeLevel(true, true);

    expect(email).toBe(password);
    expect(empty).toBeGreaterThan(510);
    expect(email).toBeCloseTo(412.5, 1);
    expect(both).toBeLessThan(315);
  });

  it("moves one family of rings per field and lines them up with both", () => {
    expect(ringPhases(false, false)).toEqual({ odd: 0, even: Math.PI });
    expect(ringPhases(true, true)).toEqual({ odd: 1.6, even: 1.6 });

    const rest = rings(false, false);
    const email = rings(true, false);
    expect(rest).toHaveLength(RING_COUNT);
    expect(email[1].d).not.toBe(rest[1].d);
    expect(email[0].d).toBe(rest[0].d);
  });
});

describe("opening", () => {
  const identity = {
    toScreen: (point: { x: number; y: number }) => point,
    toDrawing: (point: { x: number; y: number }) => point,
    scale: 1,
  };

  it("centers the whole logo on the screen", () => {
    const { logo } = openingGeometry({ width: 1440, height: 900 }, true, null);

    expect(logo.width).toBeCloseTo(1008);
    expect(logo.left).toBeCloseTo(216);
    expect(logo.top + logo.height / 2).toBeCloseTo(450);
  });

  it("starts the ball on the logo's bolt and turns each line of the name into a ring", () => {
    const geometry = openingGeometry(
      { width: 1440, height: 900 },
      true,
      identity,
    );

    expect(geometry.ball?.from).toMatch(/^translate\(.+\) scale\(0\.\d+\)$/);
    expect(geometry.ball?.rings).toHaveLength(RING_COUNT);
    // A line and its ring are drawn with the same number of points.
    const count = (d: string) => d.split("L").length;
    for (const ring of geometry.ball?.rings ?? []) {
      expect(count(ring.from)).toBe(count(ring.to));
    }
  });

  it("has no ball to place when the page has no drawing", () => {
    expect(
      openingGeometry({ width: 390, height: 844 }, false, null).ball,
    ).toBeNull();
  });
});
