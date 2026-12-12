import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

import { simulateCustomers } from "./support/simulated-customers";
import { PASSWORD, PEOPLE, simulateApi } from "./support/simulated-api";

// S2-05: customer search and profile, against the simulated API.
type Role = keyof typeof PEOPLE;

async function openAs(page: Page, role: Role, path: string) {
  await simulateApi(page);
  const customers = await simulateCustomers(page);
  await page.goto(path);
  await page.getByLabel("E-mail").fill(PEOPLE[role].email);
  await page.getByLabel("Senha", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page.getByRole("button", { name: "Sair" })).toBeVisible();
  return customers;
}

async function expectNoViolations(page: Page, disabledRules: string[] = []) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .disableRules(disabledRules)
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

// Every table fits its own area: the S2-01 table scrolls sideways inside its
// wrapper when it does not, which the page scroll does not show.
async function expectTablesToFit(page: Page) {
  const overflows = await page.evaluate(() =>
    Array.from(document.querySelectorAll("table")).map((table) => {
      const area = table.parentElement ?? table;
      return {
        name: table.querySelector("caption")?.textContent ?? "",
        overflow: area.scrollWidth - area.clientWidth,
      };
    }),
  );
  expect(overflows.length).toBeGreaterThan(0);
  for (const { name, overflow } of overflows) {
    expect(
      overflow,
      `table "${name}" is wider than the screen`,
    ).toBeLessThanOrEqual(0);
  }
}

const searchField = (page: Page) =>
  page.getByRole("combobox", { name: "Buscar cliente" });
const maracatuOption = (page: Page) =>
  page.getByRole("option", { name: /Construtora Maracatu Ltda/ });
const profileTitle = (page: Page) =>
  page.getByRole("heading", { level: 1, name: "Construtora Maracatu Ltda" });

test.describe("customers", () => {
  test("opens listing the customers, with no violations and no sideways scroll at 390 px", async ({
    page,
  }) => {
    const customers = await openAs(page, "SELLER", "/clientes");

    await expect(page.getByText("Sua carteira tem 2 clientes.")).toBeVisible();
    const rows = page.getByRole("main").getByRole("listitem");
    await expect(rows).toHaveCount(2);
    await expect(rows.first()).toContainText("Construtora Maracatu Ltda");
    await expect(rows.first()).toContainText("C0001 · Recife/PE");
    await expect(rows.first().getByText("Ativo")).toHaveCount(0);
    await expect(rows.nth(1).getByText("Bloqueado")).toBeVisible();
    await expect(page.getByText(/disponível/i)).toHaveCount(0);
    await expectNoViolations(page);
    expect(customers.searches).toEqual([]);

    await page.setViewportSize({ width: 390, height: 844 });
    await expectNoHorizontalScroll(page);
    await expectNoViolations(page);

    await page
      .getByRole("button", { name: /Construtora Maracatu Ltda/ })
      .click();
    await expect(profileTitle(page)).toBeVisible();
    await expect(page).toHaveURL(/\/clientes\/C0001$/);
  });

  test("the search replaces the list while typed, and clearing brings it back", async ({
    page,
  }) => {
    await openAs(page, "SELLER", "/clientes");
    await expect(page.getByText("Sua carteira tem 2 clientes.")).toBeVisible();

    await searchField(page).fill("mara");
    await expect(maracatuOption(page)).toBeVisible();
    await expect(page.getByText("Sua carteira tem 2 clientes.")).toBeHidden();

    await searchField(page).fill("");
    await expect(page.getByText("Sua carteira tem 2 clientes.")).toBeVisible();
  });

  test("a manager sees the subtitle of every portfolio", async ({ page }) => {
    await openAs(page, "SALES_MANAGER", "/clientes");

    await expect(
      page.getByText("Todos os clientes, de todas as carteiras (2)."),
    ).toBeVisible();
  });

  test("search and profile have no automatically detectable accessibility violations", async ({
    page,
  }) => {
    await openAs(page, "SELLER", "/clientes");

    await expect(
      page.getByRole("heading", { level: 1, name: "Clientes" }),
    ).toBeVisible();
    await expectNoViolations(page);

    await searchField(page).fill("mara");
    await expect(maracatuOption(page)).toBeVisible();
    // While the list is open, the Base UI combobox (ADR-0007) always hides the
    // rest of the page from assistive technology, menu links included, and axe
    // flags that statically. The keyboard can no longer reach them: Tab closes
    // the list first ("Tab closes the list..." below). Only that rule is
    // skipped, and only while the list is open.
    await expectNoViolations(page, ["aria-hidden-focus"]);

    await maracatuOption(page).click();
    await expect(profileTitle(page)).toBeVisible();
    await expect(
      page.getByText("fonte: planilha, exportada em 06/11/2026"),
    ).toBeVisible();
    await expectNoViolations(page);
  });

  test("works with the keyboard only, from the search to a new order", async ({
    page,
  }) => {
    await openAs(page, "SELLER", "/clientes");

    await searchField(page).focus();
    await page.keyboard.type("mara");
    await expect(maracatuOption(page)).toBeVisible();
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");

    await expect(profileTitle(page)).toBeVisible();
    await expect(page).toHaveURL(/\/clientes\/C0001$/);
    await page.getByRole("button", { name: "Novo pedido" }).focus();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/pedidos\/novo\?cliente=C0001$/);
  });

  test("Tab closes the list and gives the page back to assistive technology", async ({
    page,
  }) => {
    await openAs(page, "SELLER", "/clientes");

    await searchField(page).focus();
    await page.keyboard.type("mara");
    await expect(maracatuOption(page)).toBeVisible();
    await page.keyboard.press("Tab");

    await expect(maracatuOption(page)).toHaveCount(0);
    await expect(
      page.locator("[aria-hidden='true'] a, [aria-hidden='true'] button"),
    ).toHaveCount(0);
    await expectNoViolations(page);
  });

  test("shows the last sync badge on the profile", async ({ page }) => {
    await openAs(page, "SELLER", "/clientes/C0001");

    await expect(profileTitle(page)).toBeVisible();
    // The simulated API answers 2026-12-01T10:50:00Z: 07:50 in Recife.
    await expect(
      page.getByRole("main").getByText("Atualizado em 01/12/2026, 07:50"),
    ).toBeVisible();
  });

  test("refreshes the customer now, with the new time, accessible", async ({
    page,
  }) => {
    const customers = await openAs(page, "SELLER", "/clientes/C0001");
    await expect(profileTitle(page)).toBeVisible();

    await page.getByRole("button", { name: "Atualizar agora" }).click();

    await expect(
      page
        .getByRole("main")
        .getByText("Cliente atualizado em 11/12/2026, 14:25"),
    ).toBeVisible();
    await expect(page.getByText("R$ 23.200,00")).toBeVisible();
    expect(customers.refreshes).toBe(1);
    await expectNoViolations(page);
  });

  test("answers the search in less than 2 seconds, with one call per pause", async ({
    page,
  }) => {
    const customers = await openAs(page, "SELLER", "/clientes");

    await searchField(page).focus();
    const startedAt = Date.now();
    await page.keyboard.type("maracatu");
    await expect(maracatuOption(page)).toBeVisible();
    const elapsedMs = Date.now() - startedAt;

    expect(elapsedMs).toBeLessThan(2_000);
    expect(customers.searches).toEqual(["maracatu"]);
  });

  test("has no horizontal scroll at 390 px, on the search and the profile", async ({
    page,
  }) => {
    await openAs(page, "SELLER", "/clientes");
    // Signed in at the default size; then the phone width.
    await page.setViewportSize({ width: 390, height: 844 });

    await searchField(page).fill("mara");
    await expect(maracatuOption(page)).toBeVisible();
    await expectNoHorizontalScroll(page);

    await maracatuOption(page).click();
    await expect(profileTitle(page)).toBeVisible();
    await expect(
      page.getByRole("table", { name: "Títulos vencidos" }),
    ).toBeVisible();
    await expect(
      page.getByRole("table", { name: "Títulos antigos" }),
    ).toBeVisible();
    await expectNoHorizontalScroll(page);
    await expectTablesToFit(page);

    // Task owner, 2026-12-04: the due date and the source stay visible under
    // the number.
    const overdue = page.getByRole("table", { name: "Títulos vencidos" });
    for (const column of ["Parcela", "Vencimento", "Origem"]) {
      await expect(
        overdue.getByRole("columnheader", { name: column }),
      ).toBeHidden();
    }
    const overdueNumber = overdue.getByRole("rowheader").first();
    await expect(overdueNumber.getByText("ERP")).toBeVisible();
    await expect(overdueNumber.getByText("20/11/2026")).toBeVisible();

    const old = page.getByRole("table", { name: "Títulos antigos" });
    await expect(
      old.getByRole("columnheader", { name: "Vencimento" }),
    ).toBeHidden();
    await expect(
      old.getByRole("rowheader").first().getByText("30/06/2025"),
    ).toBeVisible();
    await expect(
      page.getByText("fonte: planilha, exportada em 06/11/2026"),
    ).toBeVisible();
  });

  test("keeps the columns on a wide screen, with nothing under the number", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await openAs(page, "SELLER", "/clientes/C0001");
    await expect(profileTitle(page)).toBeVisible();

    const overdue = page.getByRole("table", { name: "Títulos vencidos" });
    for (const column of ["Parcela", "Vencimento", "Origem"]) {
      await expect(
        overdue.getByRole("columnheader", { name: column }),
      ).toBeVisible();
    }
    const overdueNumber = overdue.getByRole("rowheader").first();
    await expect(overdueNumber.getByText("ERP")).toBeHidden();
    await expect(overdueNumber.getByText("20/11/2026")).toBeHidden();

    const old = page.getByRole("table", { name: "Títulos antigos" });
    await expect(
      old.getByRole("columnheader", { name: "Vencimento" }),
    ).toBeVisible();
    await expect(
      old.getByRole("rowheader").first().getByText("30/06/2025"),
    ).toBeHidden();
    await expectTablesToFit(page);
  });

  test("goes back to the customers with the keyboard", async ({ page }) => {
    await openAs(page, "SELLER", "/clientes/C0001");
    await expect(profileTitle(page)).toBeVisible();

    await page
      .getByRole("main")
      .getByRole("link", { name: "Clientes" })
      .focus();
    await page.keyboard.press("Enter");

    await expect(page).toHaveURL(/\/clientes$/);
    await expect(searchField(page)).toBeVisible();
  });

  test("a blocked customer: one notice, the button disabled with the reason, accessible at 390 px", async ({
    page,
  }) => {
    await openAs(page, "SELLER", "/clientes/C0002");
    await expect(
      page.getByRole("heading", { level: 1, name: "Comercial Surubim Ltda" }),
    ).toBeVisible();

    const notice = page.getByRole("alert");
    await expect(notice).toContainText("Este cliente não pode comprar agora");
    await expect(notice).toContainText(
      "Está bloqueado no ERP. Fale com o financeiro.",
    );
    const button = page.getByRole("button", { name: "Novo pedido" });
    await expect(button).toHaveAttribute("aria-disabled", "true");
    await expect(button).toHaveAccessibleDescription(
      "Cliente bloqueado no ERP",
    );
    await expectNoViolations(page);

    await page.setViewportSize({ width: 390, height: 844 });
    await expectNoHorizontalScroll(page);
    await expectNoViolations(page);
  });

  test("keeps the search when coming back from a profile, until a reload", async ({
    page,
  }) => {
    await openAs(page, "SELLER", "/clientes");
    await searchField(page).fill("mara");
    await maracatuOption(page).click();
    await expect(profileTitle(page)).toBeVisible();

    await page.goBack();
    await expect(searchField(page)).toHaveValue("mara");
    await expect(maracatuOption(page)).toBeVisible();

    await maracatuOption(page).click();
    await expect(profileTitle(page)).toBeVisible();
    await page
      .getByRole("main")
      .getByRole("link", { name: "Clientes" })
      .click();
    await expect(searchField(page)).toHaveValue("mara");
    await expect(maracatuOption(page)).toBeVisible();

    await page.reload();
    await expect(searchField(page)).toHaveValue("");
  });

  test("names the browser tab DistriLux", async ({ page }) => {
    await openAs(page, "SELLER", "/clientes");

    await expect(page).toHaveTitle("DistriLux");
  });

  test("does not offer a new order to finance", async ({ page }) => {
    await openAs(page, "FINANCE", "/clientes/C0001");

    await expect(profileTitle(page)).toBeVisible();
    await expect(page.getByRole("button", { name: "Novo pedido" })).toHaveCount(
      0,
    );
  });
});
