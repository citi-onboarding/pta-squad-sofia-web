import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const BACKGROUND = "rgb(245, 247, 250)";

test("shows every group of tokens and the pieces ready so far", async ({
  page,
}) => {
  await page.goto("/design-system");

  await expect(
    page.getByRole("heading", { level: 1, name: "Design system" }),
  ).toBeVisible();

  for (const name of [
    "Cores",
    "Tipografia",
    "Espaçamentos",
    "Cantos",
    "Movimento",
    "Status do pedido",
    "Atualizado em",
    "Mensagens",
  ]) {
    await expect(
      page.getByRole("heading", { level: 2, name, exact: true }),
    ).toBeVisible();
  }
});

test("uses Manrope for titles and Inter for the rest, without other servers", async ({
  page,
  baseURL,
}) => {
  const otherServers: string[] = [];
  page.on("request", (request) => {
    const url = new URL(request.url());

    if (url.protocol.startsWith("http") && url.origin !== baseURL) {
      otherServers.push(request.url());
    }
  });

  await page.goto("/design-system");
  await page.evaluate(() => document.fonts.ready);

  const title = page.getByRole("heading", {
    level: 1,
    name: "Design system",
  });
  await expect(title).toHaveCSS("font-family", /^"Manrope Variable"/);
  await expect(page.locator("body")).toHaveCSS(
    "font-family",
    /^"Inter Variable"/,
  );

  // The browser asks for a font only after it lays out text that uses it, so
  // the list is read until both arrive.
  await expect
    .poll(() =>
      page.evaluate(() =>
        [...document.fonts]
          .filter((font) => font.status === "loaded")
          .map((font) => font.family.replaceAll('"', "")),
      ),
    )
    .toEqual(expect.arrayContaining(["Manrope Variable", "Inter Variable"]));
  expect(otherServers).toEqual([]);
});

test("keeps the light background when the system prefers dark", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/design-system");

  await expect(page.locator("body")).toHaveCSS("background-color", BACKGROUND);
});

test("makes changes instant for people who asked for reduced motion", async ({
  page,
}) => {
  await page.goto("/design-system");
  const sample = page.getByTestId("motion-base");
  await expect(sample).toHaveCSS("transition-duration", "0.18s");

  await page.emulateMedia({ reducedMotion: "reduce" });

  await expect(sample).toHaveCSS("transition-duration", "0s");
});

test("has no automatically detectable accessibility violations", async ({
  page,
}) => {
  await page.goto("/design-system");
  await expect(
    page.getByRole("heading", { level: 2, name: "Cores", exact: true }),
  ).toBeVisible();

  // The query devtools also render in development, outside main.
  const accessibility = await new AxeBuilder({ page })
    .include("main")
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();

  expect(accessibility.violations).toEqual([]);
});

test("fits a 390px screen without horizontal scroll", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/design-system");
  await expect(
    page.getByRole("heading", { level: 2, name: "Mensagens", exact: true }),
  ).toBeVisible();

  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});
