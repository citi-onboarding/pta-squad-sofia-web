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

test("the seller records a contact without the portfolio filter, accessible at 390 px", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const risk = await openAs(page, "SELLER");

  await expect(page.getByLabel("Carteira")).toHaveCount(0);
  await expectNoHorizontalScroll(page);
  await expectNoViolations(page);

  const maracatu = page.getByRole("article", { name: /Construtora Maracatu/ });
  await maracatu.getByRole("button", { name: "Registrar contato" }).click();
  await expect(
    maracatu.getByText(/Último contato em 15\/12\/2026/),
  ).toBeVisible();
  expect(risk.contacts).toEqual(["C0001"]);

  await maracatu.getByRole("link", { name: "Abrir cliente" }).focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/clientes\/C0001$/);
});

// S3-02a measured four tabs with one-line labels; the screen does not add a fifth.
for (const width of [320, 390]) {
  test(`keeps four one-line tabs at ${width} px and opens the screen from the account menu`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 });
    await openAs(page, "SELLER");

    const tabs = page
      .getByRole("navigation", { name: "Abas" })
      .getByRole("link");
    await expect(tabs).toHaveText([
      "Clientes",
      "Meus pedidos",
      "Novo pedido",
      "Triagem",
    ]);
    for (const tab of await tabs.all()) {
      const lines = await tab.evaluate((element) => {
        const label = [...element.childNodes].find(
          (node) =>
            node.nodeType === Node.TEXT_NODE && node.textContent?.trim(),
        );
        if (!label) return 0;
        const range = document.createRange();
        range.selectNodeContents(label);
        return new Set([...range.getClientRects()].map((rect) => rect.top))
          .size;
      });
      // As in triage.spec.ts: at 320 px "Meus pedidos" already took two lines.
      const label = (await tab.textContent())?.trim();
      expect(lines).toBe(width === 320 && label === "Meus pedidos" ? 2 : 1);
    }

    await tabs.first().click();
    await expect(page).toHaveURL(/\/clientes$/);
    await page.getByRole("button", { name: /^Conta de / }).click();
    await page
      .getByRole("dialog")
      .getByRole("link", { name: "Clientes em risco" })
      .click();
    await expect(page).toHaveURL(/\/clientes-em-risco$/);
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expectNoViolations(page);
  });
}
