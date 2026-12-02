import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

import { TOAST_DURATION_MS } from "@/shared/ui/use-toast";

const design = readFileSync("DESIGN.md", "utf8").replaceAll("\r\n", "\n");
const css = readFileSync("src/shared/styles/globals.css", "utf8");

type Token = { path: string[]; value: string };

// DESIGN.md starts with a small YAML block: nested keys with one scalar each.
function readDesignTokens(): Token[] {
  const block = design.split("\n---\n")[0] ?? "";
  const parents: string[] = [];
  const tokens: Token[] = [];

  for (const line of block.split("\n")) {
    const match = line.match(/^( *)([\w.-]+):\s*(.*)$/);

    if (!match) {
      continue;
    }

    const [, indent = "", key = "", rawValue = ""] = match;
    parents.length = indent.length / 2;
    parents.push(key);

    if (rawValue !== "") {
      tokens.push({
        path: [...parents],
        value: rawValue.replace(/^(["'])(.*)\1$/, "$2"),
      });
    }
  }

  return tokens;
}

function normalize(value: string) {
  return value.trim().toLowerCase().replaceAll(/\s+/g, " ");
}

function readTheme() {
  const theme = css.match(/@theme[^{]*\{([\s\S]*?)\n\}/)?.[1] ?? "";

  return new Map(
    [...theme.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map((match) => [
      match[1] as string,
      normalize(match[2] as string),
    ]),
  );
}

const designTokens = readDesignTokens();
const theme = readTheme();

function tokensOf(section: string) {
  return designTokens
    .filter((token) => token.path[0] === section)
    .map((token) => [token.path.slice(1).join("-"), token.value] as const);
}

const sourceFiles = readdirSync("src", { recursive: true, encoding: "utf8" })
  .filter((file) => /\.tsx?$/.test(file) && !/\.test\.tsx?$/.test(file))
  .map((file) => {
    const fullPath = path.join("src", file);

    return [
      fullPath.replaceAll("\\", "/"),
      readFileSync(fullPath, "utf8"),
    ] as const;
  });

describe("design tokens", () => {
  it.each([
    "colors",
    "typography",
    "spacing",
    "rounded",
    "motion",
    "focus-ring",
    "shadow",
    "breakpoints",
  ])("reads the section %s of DESIGN.md", (section) => {
    expect(tokensOf(section)).not.toEqual([]);
  });

  it.each(tokensOf("colors"))("has the color %s", (name, value) => {
    expect(theme.get(`--color-${name}`)).toBe(normalize(value));
  });

  it.each([
    "status-error-alert-ink",
    "status-ok-alert-ink",
    "status-info-alert-ink",
    "disabled-ink",
  ])("names the color %s in DESIGN.md and in the theme", (name) => {
    const value = Object.fromEntries(tokensOf("colors"))[name] ?? "";

    expect(value).toMatch(/^#[0-9A-F]{6}$/i);
    expect(theme.get(`--color-${name}`)).toBe(normalize(value));
  });

  it("defines the information alert in DESIGN.md", () => {
    const alert = Object.fromEntries(tokensOf("components"));

    expect(alert["alert-info-backgroundColor"]).toBe(
      "{colors.status.info-soft}",
    );
    expect(alert["alert-info-textColor"]).toBe(
      "{colors.status.info-alert-ink}",
    );
  });

  it.each(tokensOf("spacing").filter(([name]) => name !== "unit"))(
    "has the spacing %s",
    (name, value) => {
      expect(theme.get(`--spacing-${name}`)).toBe(normalize(value));
    },
  );

  it("uses the spacing unit of DESIGN.md", () => {
    expect(theme.get("--spacing")).toBe("4px");
  });

  it.each(tokensOf("rounded"))("has the corner %s", (name, value) => {
    expect(theme.get(`--radius-${name}`)).toBe(normalize(value));
  });

  it.each(
    tokensOf("typography")
      .filter(([name]) => name.endsWith("-fontSize"))
      .map(([name, value]) => [name.replace("-fontSize", ""), value] as const),
  )("has the text style %s", (name, fontSize) => {
    const style = Object.fromEntries(tokensOf("typography"));
    const letterSpacing = style[`${name}-letterSpacing`];

    expect(theme.get(`--text-${name}`)).toBe(normalize(fontSize));
    expect(theme.get(`--text-${name}--line-height`)).toBe(
      style[`${name}-lineHeight`],
    );
    expect(theme.get(`--text-${name}--font-weight`)).toBe(
      style[`${name}-fontWeight`],
    );
    expect(theme.get(`--text-${name}--letter-spacing`)).toBe(letterSpacing);
  });

  it.each(["press", "quick", "base"])("has the motion %s", (name) => {
    const motion = Object.fromEntries(tokensOf("motion"));

    expect(theme.get(`--transition-duration-${name}`)).toBe(
      motion[`${name}-duration`],
    );
    expect(theme.get(`--ease-${name}`)).toBe(motion[`${name}-timingFunction`]);
  });

  it("uses the message duration of DESIGN.md", () => {
    const motion = Object.fromEntries(tokensOf("motion"));

    expect(`${TOAST_DURATION_MS}ms`).toBe(motion["toast-duration"]);
  });

  it.each(tokensOf("shadow"))("has the shadow %s", (name, value) => {
    expect(theme.get(`--shadow-${name}`)).toBe(normalize(value));
  });

  it("has the focus ring", () => {
    const [[, value] = ["", ""]] = tokensOf("focus-ring");

    expect(theme.get("--shadow-focus-ring")).toBe(normalize(value));
  });

  it("has only the colors of DESIGN.md", () => {
    expect(css).toMatch(/--color-\*:\s*initial;/);
  });

  it.each(tokensOf("breakpoints"))("has the screen width %s", (name, value) => {
    expect(theme.get(`--breakpoint-${name}`)).toBe(normalize(value));
  });

  it("has only the screen widths of DESIGN.md", () => {
    expect(css).toMatch(/--breakpoint-\*:\s*initial;/);
    expect(
      [...theme.keys()].filter((name) => name.startsWith("--breakpoint-")),
    ).toEqual(tokensOf("breakpoints").map(([name]) => `--breakpoint-${name}`));
  });

  // Container queries (@md:) follow the width of the piece and are left out.
  it.each(sourceFiles)(
    "has no screen width outside DESIGN.md in %s",
    (_file, source) => {
      expect(source).not.toMatch(
        /(?<![\w@-])(?:max-|min-)?(?:sm|md|lg|xl|2xl):(?=\S)/,
      );
      expect(source).not.toMatch(/(?<![\w@-])(?:max|min)-\[[^\]]*\]:/);
    },
  );

  it("puts the uppercase of the eyebrow in its style", () => {
    const style = Object.fromEntries(tokensOf("typography"));
    const utility = css.match(/@utility text-eyebrow \{([^}]*)\}/)?.[1] ?? "";

    expect(normalize(utility)).toBe(
      `text-transform: ${style["eyebrow-textTransform"]};`,
    );
  });

  it("uses Manrope for titles and Inter for the rest, served by the project", () => {
    expect(theme.get("--font-display") ?? "").toMatch(/^"manrope variable"/);
    expect(theme.get("--font-sans") ?? "").toMatch(/^"inter variable"/);
    expect(theme.get("--font-document") ?? "").toMatch(/^ui-monospace/);
    expect(css).not.toMatch(/arial|https?:/i);
  });

  it("has no dark mode", () => {
    expect(css).not.toMatch(/prefers-color-scheme|--color-foreground/);
  });

  it.each(sourceFiles)("has no dark mode class in %s", (_file, source) => {
    expect(source).not.toMatch(/\bdark:/);
  });

  it.each(sourceFiles)("has no loose color or size in %s", (_file, source) => {
    expect(source).not.toMatch(/#[0-9a-f]{6}\b|#[0-9a-f]{3}\b/i);
    expect(source).not.toMatch(/-\[(?:#|rgb|\d)/);
  });

  // --spacing-2xl also answers for max-w-2xl, so these widths would become paddings.
  it.each(sourceFiles)(
    "has no width named after a spacing token in %s",
    (_file, source) => {
      expect(source).not.toMatch(
        /(?<![\w-])(?:(?:max-|min-)?w|size|basis|columns)-(?:xs|sm|md|lg|xl|2xl|3xl|4xl)\b/,
      );
    },
  );
});
