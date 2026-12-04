import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

import { simulateCustomers } from "./support/simulated-customers";
import { PASSWORD, PEOPLE, simulateApi } from "./support/simulated-api";
import {
  DRAFT_ID,
  FERNANDA_ID,
  SENT_ID,
  simulateMyOrders,
} from "./support/simulated-my-orders";
import { simulateOrders } from "./support/simulated-orders";

// S2-09: "Meus pedidos" and the order detail panel, against the simulated API.
type Role = keyof typeof PEOPLE;

async function signIn(page: Page, role: Role) {
  await page.getByLabel("E-mail").fill(PEOPLE[role].email);
  await page.getByLabel("Senha", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Entrar" }).click();
  // Not "Sair": the order panel may already cover the page, and at 390 px
  // the button is inside the account menu.
  await expect(page).not.toHaveURL(/\/entrar/);
}

async function openAs(page: Page, role: Role, path: string) {
  await simulateApi(page);
  await simulateCustomers(page);
  await simulateOrders(page);
  const myOrders = await simulateMyOrders(page);
  await page.goto(path);
  await signIn(page, role);
  return myOrders;
}

async function expectNoViolations(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(violations).toEqual([]);
}

async function expectNoSidewaysScroll(page: Page) {
  const overflows = await page.evaluate(() =>
    [
      document.documentElement,
      ...document.querySelectorAll('[role="dialog"]'),
    ].map((area) => area.scrollWidth - area.clientWidth),
  );
  for (const overflow of overflows) expect(overflow).toBeLessThanOrEqual(0);
}

const title = (page: Page) =>
  page.getByRole("heading", { level: 1, name: "Meus pedidos" });
const list = (page: Page) => page.getByRole("table", { name: "Meus pedidos" });
const rows = (page: Page) => list(page).locator("tbody tr");
const rowOf = (page: Page, text: string) =>
  rows(page).filter({ hasText: text });
const panel = (page: Page, name: string) => page.getByRole("dialog", { name });

test.describe("my orders", () => {
  test("Lista: one's own orders, newest first, with the last sync", async ({
    page,
  }) => {
    await openAs(page, "SELLER", "/pedidos");

    await expect(title(page)).toBeVisible();
    await expect(
      page.getByRole("main").getByText("Atualizado em 01/12/2026, 07:50"),
    ).toBeVisible();
    await expect(rows(page)).toHaveCount(3);
    await expect(rowOf(page, "70412")).toContainText("Enviado ao ERP");
    await expect(rowOf(page, "70398")).toContainText("Faturado");
    await expect(rowOf(page, "Comercial Surubim")).toContainText("Rascunho");
  });

  test("Continuar: a draft opens in the editor, without the panel", async ({
    page,
  }) => {
    await openAs(page, "SELLER", "/pedidos");

    await rowOf(page, "Comercial Surubim")
      .getByRole("button", { name: "Continuar" })
      .click();

    await expect(page).toHaveURL(new RegExp(`/pedidos/${DRAFT_ID}/editar$`));
    await expect(page.getByRole("dialog")).toHaveCount(0);
  });

  test("Filtros: the status and the customer go to the address and survive a reload", async ({
    page,
  }) => {
    const myOrders = await openAs(page, "SELLER", "/pedidos");
    await expect(rows(page)).toHaveCount(3);

    await page.getByLabel("Status").selectOption({ label: "Faturado" });
    await expect(page).toHaveURL(/\/pedidos\?status=INVOICED$/);
    await expect(rows(page)).toHaveCount(1);
    await expect(rows(page)).toContainText("70398");

    await page.getByLabel("Status").selectOption({ label: "Todos os status" });
    await page.getByLabel("Cliente").fill("surubim");
    await expect(page).toHaveURL(/\/pedidos\?cliente=surubim$/);
    await expect(rows(page)).toHaveCount(1);
    expect(myOrders.lists.at(-1)?.get("customer")).toBe("surubim");

    await page.reload();
    await expect(page.getByLabel("Cliente")).toHaveValue("surubim");
    await expect(rows(page)).toHaveCount(1);
    await expect(rows(page)).toContainText("Comercial Surubim");
  });

  test("Detalhe: a click opens the panel; Escape closes it and keeps the filters", async ({
    page,
  }) => {
    await openAs(page, "SELLER", "/pedidos?status=SENT_TO_ERP");

    await rowOf(page, "70412")
      .getByRole("button", { name: /Construtora Maracatu/ })
      .click();

    const detail = panel(page, "Construtora Maracatu Ltda");
    await expect(detail).toBeVisible();
    await expect(page).toHaveURL(
      new RegExp(`/pedidos/${SENT_ID}\\?status=SENT_TO_ERP$`),
    );
    await expect(
      detail.getByRole("table", { name: "Itens do pedido" }),
    ).toContainText("P0012");
    await expect(detail.getByRole("list", { name: "Histórico" })).toContainText(
      "Pedido 70412 recebido pelo ERP",
    );
    await expect(detail).toContainText("Nenhum título gerado ainda.");

    await page.keyboard.press("Escape");

    await expect(detail).toHaveCount(0);
    await expect(page).toHaveURL(/\/pedidos\?status=SENT_TO_ERP$/);
  });

  test("Detalhe: Enter on a row opens the panel, and a reload keeps it open", async ({
    page,
  }) => {
    await openAs(page, "SELLER", "/pedidos");

    await rowOf(page, "70398")
      .getByRole("button", { name: /Construtora Maracatu/ })
      .press("Enter");
    const detail = panel(page, "Construtora Maracatu Ltda");
    await expect(detail).toContainText(
      "O ERP registrou R$ 14.010,00, R$ 10,00 a mais que o portal",
    );
    await expect(
      detail.getByRole("table", { name: "Títulos gerados" }),
    ).toContainText("Em aberto");

    await page.reload();

    await expect(
      panel(page, "Construtora Maracatu Ltda").getByRole("table", {
        name: "Títulos gerados",
      }),
    ).toContainText("905501");
  });

  test("Pedido não encontrado: another person's order shows nothing of it", async ({
    page,
  }) => {
    await openAs(page, "SELLER", `/pedidos/${FERNANDA_ID}`);

    const notFound = panel(page, "Pedido não encontrado");
    await expect(notFound).toBeVisible();
    await expect(notFound).not.toContainText("Frevo");
  });

  test("Só os meus: after Patrícia signs out, Fernanda never sees her orders", async ({
    page,
  }) => {
    await openAs(page, "SELLER", "/pedidos");
    await expect(rows(page)).toHaveCount(3);

    // Within the same page, so only the sign-out may clear what was kept.
    await page.getByRole("button", { name: "Sair" }).first().click();
    await signIn(page, "SALES_MANAGER");
    await page
      .getByRole("navigation", { name: "Menu" })
      .getByRole("link", { name: "Meus pedidos" })
      .click();

    await expect(title(page)).toBeVisible();
    await expect(rowOf(page, "Elétrica Frevo")).toBeVisible();
    await expect(rows(page)).toHaveCount(1);
    await expect(list(page)).not.toContainText("Maracatu");
  });

  test("Financeiro: the screen is not available, and not in the menu", async ({
    page,
  }) => {
    await openAs(page, "FINANCE", "/pedidos");

    await expect(
      page.getByRole("heading", {
        level: 1,
        name: "Você não tem acesso a esta página",
      }),
    ).toBeVisible();
    await expect(
      page
        .getByRole("navigation", { name: "Menu" })
        .getByRole("link", { name: "Meus pedidos" }),
    ).toHaveCount(0);
  });

  test("Vazio: with no order, the card's message and the way to a customer", async ({
    page,
  }) => {
    const myOrders = await openAs(page, "SELLER", "/pedidos");
    myOrders.orders.SELLER.length = 0;
    await page.reload();

    await expect(page.getByText("Você ainda não fez pedidos")).toBeVisible();
    await page.getByRole("link", { name: "Buscar cliente" }).click();
    await expect(page).toHaveURL(/\/clientes$/);
  });

  test("Celular and Acessibilidade: at 390 px nothing scrolls sideways, and axe finds nothing", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await openAs(page, "SELLER", "/pedidos");
    await expect(rows(page)).toHaveCount(3);

    await expectNoSidewaysScroll(page);
    await expectNoViolations(page);

    await rowOf(page, "70398")
      .getByRole("button", { name: /Construtora Maracatu/ })
      .click();
    await expect(
      panel(page, "Construtora Maracatu Ltda").getByRole("table", {
        name: "Títulos gerados",
      }),
    ).toBeVisible();

    await expectNoSidewaysScroll(page);
    await expectNoViolations(page);
  });
});
