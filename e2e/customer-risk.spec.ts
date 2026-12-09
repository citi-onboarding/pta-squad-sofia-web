import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

import { PASSWORD, PEOPLE, simulateApi } from "./support/simulated-api";
import { simulateRisk } from "./support/simulated-risk";

// S3-07: the customers at risk screen, against the simulated API.
type Role = keyof typeof PEOPLE;

async function openAs(page: Page, role: Role) {
  await simulateApi(page);
  const risk = await simulateRisk(page);
  await page.goto("/clientes-em-risco");
  await page.getByLabel("E-mail").fill(PEOPLE[role].email);
  await page.getByLabel("Senha", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(
    page.getByRole("heading", { level: 1, name: "Clientes em risco" }),
  ).toBeVisible();
  await expect(
    page.getByRole("article", { name: /Construtora Maracatu/ }),
  ).toBeVisible();
  return risk;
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

test("the manager filters and records a contact, with no accessibility violations", async ({
  page,
}) => {
  const risk = await openAs(page, "SALES_MANAGER");
  await expectNoViolations(page);

  await page.getByLabel("Segmento").selectOption("Construção");
  await expect(page).toHaveURL(/segmento=Constru/);
  await expect(
    page.getByRole("article", { name: /Comercial Surubim/ }),
  ).toHaveCount(0);

  const maracatu = page.getByRole("article", { name: /Construtora Maracatu/ });
  await expect(
    maracatu.getByText("Risco alto sem contato há mais de 5 dias úteis"),
  ).toBeVisible();
  await maracatu.getByRole("button", { name: "Registrar contato" }).click();
  await expect(
    maracatu.getByText("Último contato em 15/12/2026, por Fernanda Rocha"),
  ).toBeVisible();
  expect(risk.contacts).toEqual(["C0001"]);
  await expectNoViolations(page);
});

test("the seller sees the list without the contact, accessible at 390 px", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openAs(page, "SELLER");

  await expect(page.getByLabel("Carteira")).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: /Registrar contato/ }),
  ).toHaveCount(0);
  await expectNoHorizontalScroll(page);
  await expectNoViolations(page);

  await page
    .getByRole("article", { name: /Construtora Maracatu/ })
    .getByRole("link", { name: "Abrir cliente" })
    .focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/clientes\/C0001$/);
});
