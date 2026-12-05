import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

// AGENTS.md: modules (here, features) must not import other features; the
// pages in src/app put them together.
const FEATURES = path.resolve(__dirname);

function filesOf(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(directory, entry.name);
    if (entry.isDirectory()) return filesOf(full);
    return /\.(ts|tsx)$/.test(entry.name) ? [full] : [];
  });
}

function importsOf(file: string): string[] {
  const source = readFileSync(file, "utf8");
  return [...source.matchAll(/(?:from|import)\s*\(?\s*["']([^"']+)["']/g)].map(
    ([, specifier]) => specifier ?? "",
  );
}

// The feature an import reaches, or undefined when it is not a feature.
function featureOf(file: string, specifier: string): string | undefined {
  let target: string | undefined;
  if (specifier.startsWith("@/features/")) {
    target = path.join(FEATURES, specifier.slice("@/features/".length));
  } else if (specifier.startsWith(".")) {
    target = path.resolve(path.dirname(file), specifier);
  }
  if (target === undefined) return undefined;
  const relative = path.relative(FEATURES, target);
  if (relative.startsWith("..") || path.isAbsolute(relative)) return undefined;
  return relative.split(path.sep)[0];
}

const features = readdirSync(FEATURES, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name);

describe("feature boundaries", () => {
  it("finds the orders and customers features", () => {
    expect(features).toEqual(expect.arrayContaining(["customers", "orders"]));
  });

  it.each(features)("%s imports no other feature", (feature) => {
    const crossings = filesOf(path.join(FEATURES, feature)).flatMap((file) =>
      importsOf(file)
        .filter((specifier) => {
          const reached = featureOf(file, specifier);
          return reached !== undefined && reached !== feature;
        })
        .map((specifier) => `${path.relative(FEATURES, file)} → ${specifier}`),
    );

    expect(crossings).toEqual([]);
  });
});
