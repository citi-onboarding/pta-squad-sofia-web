import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("renders the home page without automatically detectable accessibility violations", async ({
  page,
}) => {
  await page.goto("/");

  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "Portal de pedidos",
    }),
  ).toBeVisible();

  const accessibility = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();

  expect(accessibility.violations).toEqual([]);
});

test("serves the not-found route through the SPA fallback", async ({
  page,
}) => {
  await page.goto("/missing-route");

  await expect(
    page.getByRole("heading", { name: "Page not found" }),
  ).toBeVisible();
});

test("reports static asset health", async ({ request }) => {
  const response = await request.get("/health.json");

  expect(response.ok()).toBe(true);
  await expect(response.json()).resolves.toEqual({
    status: "ok",
    scope: "static-assets",
  });
});

test("does not offer the showcase in the production build", async ({
  page,
}) => {
  await page.goto("/design-system");

  await expect(
    page.getByRole("heading", { name: "Page not found" }),
  ).toBeVisible();
});

for (const path of ["/", "/missing-route"]) {
  test(`keeps ${path} light, readable, and wide when the system prefers dark`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

    await expect(page.locator("body")).toHaveCSS(
      "background-color",
      "rgb(245, 247, 250)",
    );

    const accessibility = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect(accessibility.violations).toEqual([]);

    const main = await page.locator("main").boundingBox();
    expect(main?.width).toBeGreaterThan(500);
  });
}
