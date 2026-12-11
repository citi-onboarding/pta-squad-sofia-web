import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

import { PASSWORD, PEOPLE, simulateApi } from "./support/simulated-api";
import { simulateDashboard } from "./support/simulated-dashboard";

// S3-04: the weekly dashboard and the overdue customers, against the
// simulated API, as the sales manager.
async function openAs(
  page: Page,
  path: string,
  title: string,
  person: keyof typeof PEOPLE = "SALES_MANAGER",
) {
  await simulateApi(page);
  const dashboard = await simulateDashboard(page);
  await page.goto(path);
  await page.getByLabel("E-mail").fill(PEOPLE[person].email);
  await page.getByLabel("Senha", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(
    page.getByRole("heading", { level: 1, name: title }),
  ).toBeVisible();
  return dashboard;
}

async function expectNoViolations(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(violations).toEqual([]);
}

async function expectNoHorizontalScroll(page: Page) {
  const { scrollWidth, clientWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
}

const plain = (text: string | null) => (text ?? "").replace(/\s+/g, " ");

test("the manager reads the week and the previous one, with no accessibility violations", async ({
  page,
}) => {
  const dashboard = await openAs(page, "/painel", "Painel");

  await expect(page.getByTestId("week-sales")).toContainText("1.500,00");
  await expect(
    page.getByRole("table", { name: "Vendas por vendedor" }),
  ).toContainText("Bruno Inventado");
  await expect(
    page.getByRole("table", { name: "Vendas por estado" }),
  ).toContainText("PB");
  await expectNoViolations(page);

  await page.getByRole("button", { name: "Semana anterior" }).click();
  await expect(page.getByText("30/11/2026 a 06/12/2026")).toBeVisible();
  expect(plain(await page.getByTestId("week-change").textContent())).toContain(
    "—",
  );
  expect(dashboard.weeks).toContain("2026-11-30");
  await expectNoViolations(page);
});

test("the manager filters the overdue customers and opens one, with no accessibility violations", async ({
  page,
}) => {
  const dashboard = await openAs(page, "/painel/atraso", "Clientes em atraso");
  const customers = page.getByRole("table", { name: "Clientes em atraso" });
  await expect(customers).toContainText("Construções Sobral Ltda");
  await expectNoViolations(page);

  await page.getByRole("combobox", { name: "Vendedor" }).selectOption("V01");
  await expect(customers).not.toContainText("Construções Sobral Ltda");
  expect(dashboard.sellerFilters).toContain("V01");

  await page.getByRole("button", { name: /Construtora Maracatu Ltda/ }).click();
  const titles = page.getByRole("table", {
    name: "Títulos vencidos de Construtora Maracatu Ltda",
  });
  await expect(titles).toContainText("30/11/2026");
  expect(plain(await titles.textContent())).toContain("R$ 600,00");
  await expectNoViolations(page);
});

for (const path of ["/painel", "/painel/atraso"]) {
  test(`${path} fits a 390 px phone with no accessibility violations`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await openAs(
      page,
      path,
      path === "/painel" ? "Painel" : "Clientes em atraso",
    );
    await expect(page.getByRole("table").first()).toBeVisible();

    await expectNoHorizontalScroll(page);
    await expectNoViolations(page);
  });
}

// S3-17: finance reads the same dashboard, read-only, from its menu.
test("finance opens the dashboard and the overdue customers from its menu, with no accessibility violations", async ({
  page,
}) => {
  await openAs(page, "/painel", "Painel", "FINANCE");
  await expect(page.getByTestId("week-sales")).toContainText("1.500,00");
  await expectNoViolations(page);

  await page
    .getByRole("navigation")
    .getByRole("link", { name: "Clientes em atraso" })
    .first()
    .click();
  await expect(
    page.getByRole("heading", { level: 1, name: "Clientes em atraso" }),
  ).toBeVisible();
  await expect(
    page.getByRole("table", { name: "Clientes em atraso" }),
  ).toContainText("Construções Sobral Ltda");
  await expectNoViolations(page);
});

test("the seller gets no access to /painel", async ({ page }) => {
  await simulateApi(page);
  await page.goto("/painel");
  await page.getByLabel("E-mail").fill(PEOPLE.SELLER.email);
  await page.getByLabel("Senha", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(
    page.getByRole("heading", { name: "Você não tem acesso a esta página" }),
  ).toBeVisible();
});
