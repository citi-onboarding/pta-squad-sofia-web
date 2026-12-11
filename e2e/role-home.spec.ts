import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

import { PASSWORD, PEOPLE, simulateApi } from "./support/simulated-api";
import { AT_RISK, RISK_PATH, simulateRisk } from "./support/simulated-risk";

// S3-12: the home of each role (openspec/changes/add-role-home), against the
// simulated API. Every customer is invented.
type Role = keyof typeof PEOPLE;
type CustomerAtRisk = (typeof AT_RISK)[number];

const HIGHLIGHT = "Risco alto sem contato há mais de 5 dias úteis";
const NOT_CALCULATED = "O risco ainda não foi calculado.";
const EMPTY = "Nenhum cliente da sua carteira em risco alto.";

const [HIGH_TEMPLATE, MEDIUM_TEMPLATE] = AT_RISK as [
  CustomerAtRisk,
  CustomerAtRisk,
];

function high(index: number, needsContact: boolean): CustomerAtRisk {
  const number = String(index).padStart(2, "0");
  return {
    ...HIGH_TEMPLATE,
    customerCode: `H${number}`,
    customerName: `Mercado Fictício ${number} Ltda`,
    reason: `Está há ${60 + index} dias sem comprar.`,
    reasons: [
      { code: "SILENCE_LONG", text: `Está há ${60 + index} dias sem comprar.` },
    ],
    highSince: `2026-11-${number}`,
    needsContact,
  };
}

// In the API's priority order (needing contact first, then the longest in
// HIGH); one MEDIUM sent ahead of them must still be left out.
const SEVEN_HIGH = [1, 2, 3, 4, 5, 6, 7].map((index) =>
  high(index, index <= 2),
);
const PORTFOLIO: CustomerAtRisk[] = [
  { ...MEDIUM_TEMPLATE, customerName: "Comercial Médio Fictício Ltda" },
  ...SEVEN_HIGH,
];

const heading = (page: Page, name: string) =>
  page.getByRole("heading", { level: 1, name });
const riskSection = (page: Page) =>
  page.getByRole("region", { name: "Clientes em risco" });

async function signIn(page: Page, role: Role) {
  await page.getByLabel("E-mail").fill(PEOPLE[role].email);
  await page.getByLabel("Senha", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Entrar" }).click();
}

async function openHome(
  page: Page,
  role: Role,
  setUp: (risk: Awaited<ReturnType<typeof simulateRisk>>) => void = () => {},
) {
  const api = await simulateApi(page);
  const risk = await simulateRisk(page);
  setUp(risk);
  await page.goto("/");
  await signIn(page, role);
  // Signed in: the form is gone (on a phone "Sair" is inside the account menu).
  await expect(page.getByLabel("E-mail")).toHaveCount(0);
  return { api, risk };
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

async function expectNoApiStatus(page: Page) {
  await expect(page.getByText("Portal de pedidos")).toHaveCount(0);
  for (const text of ["API online", "API fora do ar", "Verificando API..."]) {
    await expect(page.getByText(text)).toHaveCount(0);
  }
}

test.describe("seller", () => {
  test("sees only high risk, at most five, in order, with the reason and the highlight", async ({
    page,
  }) => {
    const { api } = await openHome(page, "SELLER", (risk) => {
      risk.items = PORTFOLIO;
    });

    await expect(heading(page, "Início")).toBeVisible();
    await expect(page.getByRole("main").getByText("Vendedor")).toBeVisible();
    const section = riskSection(page);
    const customers = section.getByRole("listitem");
    await expect(customers).toHaveCount(5);
    for (const [position, customer] of SEVEN_HIGH.slice(0, 5).entries()) {
      const item = customers.nth(position);
      await expect(item).toContainText(customer.customerName);
      await expect(item).toContainText(customer.reason);
      if (customer.needsContact) {
        await expect(item.getByText(HIGHLIGHT)).toBeVisible();
      } else {
        await expect(item.getByText(HIGHLIGHT)).toHaveCount(0);
      }
    }
    await expect(section.getByText("Mercado Fictício 06 Ltda")).toHaveCount(0);
    await expect(
      section.getByText("Comercial Médio Fictício Ltda"),
    ).toHaveCount(0);
    await expectNoApiStatus(page);
    expect(api.of("/health/live")).toEqual([]);
    await expectNoViolations(page);
  });

  test("shows the context of each customer and opens its profile by keyboard", async ({
    page,
  }) => {
    await openHome(page, "SELLER", (risk) => {
      risk.items = [
        high(1, true),
        { ...high(2, false), lastPurchaseOn: null, highSince: null },
      ];
    });

    const customers = riskSection(page).getByRole("listitem");
    const first = customers.nth(0);
    await expect(first.getByText("Risco alto", { exact: true })).toBeVisible();
    await expect(first).toContainText("Última compra 14/10/2026");
    await expect(first).toContainText("12 meses R$ 120.000,00");
    await expect(first).toContainText("Em risco alto desde 01/11/2026");
    const second = customers.nth(1);
    await expect(second).toContainText("Sem compra registrada");
    await expect(second).not.toContainText("Em risco alto desde");

    // One single link per customer, with nothing else to click inside it.
    const link = first.getByRole("link");
    await expect(link).toHaveCount(1);
    await link.focus();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/clientes\/H01$/);
  });

  test("opens the full list from Ver todos", async ({ page }) => {
    await openHome(page, "SELLER");

    await riskSection(page).getByRole("link", { name: "Ver todos" }).click();

    await expect(page).toHaveURL(/\/clientes-em-risco$/);
    await expect(heading(page, "Clientes em risco")).toBeVisible();
  });

  test("says when no customer of the portfolio is in high risk", async ({
    page,
  }) => {
    await openHome(page, "SELLER", (risk) => {
      risk.items = [{ ...MEDIUM_TEMPLATE }];
    });

    await expect(riskSection(page).getByText(EMPTY)).toBeVisible();
    await expect(riskSection(page).getByRole("listitem")).toHaveCount(0);
    await expectNoViolations(page);
  });

  test("says when the risk was not calculated yet", async ({ page }) => {
    await openHome(page, "SELLER", (risk) => {
      risk.calculatedAt = null;
      risk.items = [];
    });

    await expect(riskSection(page).getByText(NOT_CALCULATED)).toBeVisible();
    await expectNoViolations(page);
  });

  test("shows an error and recovers with Tentar de novo", async ({ page }) => {
    const { risk } = await openHome(page, "SELLER", (simulated) => {
      simulated.failure = 500;
    });

    const retry = riskSection(page).getByRole("button", {
      name: "Tentar de novo",
    });
    await expect(retry).toBeVisible({ timeout: 15_000 });
    await expectNoViolations(page);
    const before = risk.listed;

    risk.failure = null;
    await retry.click();

    await expect(
      riskSection(page).getByText(AT_RISK[0]?.customerName ?? ""),
    ).toBeVisible();
    expect(risk.listed).toBeGreaterThan(before);
  });

  test("fits 390 px without sideways scroll and without violations", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await openHome(page, "SELLER", (risk) => {
      risk.items = PORTFOLIO;
    });

    await expect(riskSection(page).getByRole("listitem")).toHaveCount(5);
    await expectNoHorizontalScroll(page);
    await expectNoViolations(page);
  });
});

test("the sales manager keeps the blocked orders and sees no customers at risk", async ({
  page,
}) => {
  const { api, risk } = await openHome(page, "SALES_MANAGER");

  await expect(heading(page, "Início")).toBeVisible();
  await expect(
    page.getByRole("region", { name: "Pedidos bloqueados por crédito" }),
  ).toBeVisible();
  await expect(riskSection(page)).toHaveCount(0);
  expect(risk.listed).toBe(0);
  expect(api.of(RISK_PATH)).toEqual([]);
  await expectNoApiStatus(page);
  await expectNoViolations(page);
});

test("finance opens on the approvals, also from the logo", async ({ page }) => {
  const { risk } = await openHome(page, "FINANCE");

  await expect(heading(page, "Aprovações")).toBeVisible();
  await expect(page).toHaveURL(/\/aprovacoes$/);

  await page.getByRole("link", { name: "Clientes" }).first().click();
  await expect(page).toHaveURL(/\/clientes$/);
  await page
    .getByRole("link", { name: "DistriLux: ir para o Início" })
    .first()
    .click();

  await expect(page).toHaveURL(/\/aprovacoes$/);
  await expect(heading(page, "Aprovações")).toBeVisible();
  expect(risk.listed).toBe(0);
  await expectNoViolations(page);
});

test("the administrator keeps the home of S3-09", async ({ page }) => {
  const { risk } = await openHome(page, "ADMIN");

  await expect(heading(page, "Início")).toBeVisible();
  await expect(page).toHaveURL(/\/$/);
  await expect(
    page.getByRole("main").getByText("Carga do histórico").first(),
  ).toBeVisible();
  await expect(riskSection(page)).toHaveCount(0);
  expect(risk.listed).toBe(0);
  await expectNoApiStatus(page);
});
