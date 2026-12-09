import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

import { simulateCustomers } from "./support/simulated-customers";
import { PASSWORD, PEOPLE, simulateApi } from "./support/simulated-api";
import { PRODUCTS, simulateOrders } from "./support/simulated-orders";

// S2-06: building an order draft, against the simulated API.
type Role = keyof typeof PEOPLE;

async function openAs(page: Page, role: Role, path: string) {
  await simulateApi(page);
  await simulateCustomers(page);
  const orders = await simulateOrders(page);
  await page.goto(path);
  await page.getByLabel("E-mail").fill(PEOPLE[role].email);
  await page.getByLabel("Senha", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(
    page.getByRole("button", { name: "Sair" }).first(),
  ).toBeAttached();
  return orders;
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
      `table "${name}" is wider than its area`,
    ).toBeLessThanOrEqual(0);
  }
}

const editorTitle = (page: Page) =>
  page.getByRole("heading", { level: 1, name: "Novo pedido" });
const productSearch = (page: Page) =>
  page.getByRole("combobox", { name: "Buscar produto" });
const itemRows = (page: Page) =>
  page.getByRole("table", { name: "Itens do pedido" }).locator("tbody tr");
const EDIT_URL = /\/pedidos\/[0-9a-f-]{36}\/editar$/;

// Searches, chooses the first suggestion with the keyboard, and includes it.
async function include(page: Page, text: string, quantity: number) {
  await productSearch(page).fill(text);
  await expect(page.getByRole("option").first()).toBeVisible();
  await productSearch(page).press("ArrowDown");
  await productSearch(page).press("Enter");
  const field = page.getByRole("textbox", { name: "Quantidade", exact: true });
  await field.fill(String(quantity));
  await field.press("Enter");
  await expect(field).toHaveCount(0);
}

async function newDraft(page: Page, role: Role = "SELLER") {
  const orders = await openAs(page, role, "/pedidos/novo?cliente=C0001");
  await expect(page).toHaveURL(EDIT_URL);
  await expect(editorTitle(page)).toBeVisible();
  return orders;
}

test.describe("new order", () => {
  test("from the profile: creates one draft, opens it, and a reload creates no other", async ({
    page,
  }) => {
    const orders = await openAs(page, "SELLER", "/clientes/C0001");
    await page.getByRole("button", { name: "Novo pedido" }).click();

    await expect(page).toHaveURL(EDIT_URL);
    await expect(editorTitle(page)).toBeVisible();
    await page.reload();
    await expect(editorTitle(page)).toBeVisible();
    expect(orders.creations).toBe(1);

    await page.goBack();
    await expect(page).toHaveURL(/\/clientes\/C0001$/);
  });

  test("from the menu: asks which customer, then creates the draft", async ({
    page,
  }) => {
    const orders = await openAs(page, "SELLER", "/clientes");
    await page
      .getByRole("complementary")
      .getByRole("link", { name: "Novo pedido" })
      .click();

    await expect(
      page.getByRole("heading", { level: 1, name: "Para qual cliente?" }),
    ).toBeVisible();
    expect(orders.creations).toBe(0);
    await expectNoViolations(page);

    await page.getByRole("combobox", { name: "Buscar cliente" }).fill("mara");
    await page.getByRole("option", { name: /Construtora Maracatu/ }).click();

    await expect(page).toHaveURL(EDIT_URL);
    expect(orders.creations).toBe(1);
  });

  test("a blocked customer: the reason, and the customer choice", async ({
    page,
  }) => {
    await openAs(page, "SELLER", "/pedidos/novo?cliente=C0002");

    await expect(page.getByRole("alert")).toHaveText("Cliente não está ativo");
    await expect(
      page.getByRole("combobox", { name: "Buscar cliente" }),
    ).toBeVisible();
  });

  test("works with the keyboard only: search, quantity, and removal", async ({
    page,
  }) => {
    await newDraft(page);

    await productSearch(page).focus();
    await page.keyboard.type("2,5 mm");
    await expect(page.getByRole("option").first()).toBeVisible();
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    const quantity = page.getByRole("textbox", {
      name: "Quantidade",
      exact: true,
    });
    await quantity.focus();
    await page.keyboard.press("ControlOrMeta+a");
    await page.keyboard.type("20");
    await page.keyboard.press("Enter");

    const line = page.getByRole("textbox", {
      name: "Quantidade de Cabo flexível 2,5 mm² 750 V",
    });
    await expect(line).toHaveValue("20");
    await expect(itemRows(page).first()).toContainText("R$ 5.798,00");
    await expect(itemRows(page).first()).toContainText("rolo 100 m");

    await line.focus();
    await page.keyboard.press("ControlOrMeta+a");
    await page.keyboard.type("25");
    await page.keyboard.press("Enter");
    await expect(itemRows(page).first()).toContainText("R$ 7.247,50");

    await page
      .getByRole("button", { name: "Remover Cabo flexível 2,5 mm² 750 V" })
      .focus();
    await page.keyboard.press("Enter");
    await expect(page.getByText("Nenhum item ainda")).toBeVisible();
  });

  test("a repeated product adds to its line", async ({ page }) => {
    await newDraft(page);

    await include(page, "P0012", 20);
    await include(page, "P0012", 5);

    await expect(itemRows(page)).toHaveCount(1);
    await expect(
      page.getByRole("textbox", {
        name: "Quantidade de Cabo flexível 2,5 mm² 750 V",
      }),
    ).toHaveValue("25");
  });

  test("builds an order of 10 items, and the draft is the same after leaving", async ({
    page,
  }) => {
    const orders = await newDraft(page);
    const startedAt = Date.now();

    const chosen = PRODUCTS.filter((product) => product.active).slice(0, 10);
    for (const product of chosen) {
      await include(page, product.code, 2);
    }

    await expect(itemRows(page)).toHaveCount(10);
    const total = chosen.reduce(
      (sum, product) => sum + product.listPriceCents * 2,
      0,
    );
    const [order] = [...orders.orders.values()];
    expect(order?.totalCents).toBe(total);
    test.info().annotations.push({
      type: "10 items, automated",
      description: `${String(Date.now() - startedAt)} ms`,
    });

    await page.goto("/clientes");
    await page.goBack();
    await expect(itemRows(page)).toHaveCount(10);
  });

  test("warns above the limit and blocks nothing", async ({ page }) => {
    await newDraft(page);

    await include(page, "P0012", 81);

    const notice = page
      .getByRole("status")
      .filter({ hasText: "O total passa o limite disponível" });
    await expect(notice).toContainText("R$ 1.481,90");
    await expect(notice).toContainText(
      "Você ainda pode enviar: o pedido vai ser barrado e poderá ir ao financeiro.",
    );
    for (const button of await page.getByRole("button").all()) {
      await expect(button).toBeEnabled();
      await expect(button).not.toHaveAttribute("aria-disabled", "true");
    }
    await expect(productSearch(page)).toBeEnabled();
    await expectNoViolations(page);
  });

  test("another tab changed the order: says so and reloads it", async ({
    page,
  }) => {
    const orders = await newDraft(page);
    await include(page, "P0012", 20);
    const [id] = [...orders.orders.keys()];
    orders.changeElsewhere(id ?? "", 40);

    const line = page.getByRole("textbox", {
      name: "Quantidade de Cabo flexível 2,5 mm² 750 V",
    });
    await line.fill("30");
    await line.press("Enter");

    await expect(page.getByRole("alert")).toContainText(
      "O pedido mudou em outra aba",
    );
    await expect(line).toHaveValue("40");
  });

  // Task owner, 2026-12-03: the manual test with the real API found the
  // message out of view when the page was scrolled down to the items.
  for (const { name, width, height } of [
    { name: "on a wide screen", width: 1280, height: 600 },
    { name: "on a phone", width: 390, height: 844 },
  ]) {
    test(`another tab changed the order, seen from the last items ${name}: the message stays in view until "Fechar"`, async ({
      page,
    }) => {
      const orders = await openAs(page, "SELLER", "/clientes");
      await page.setViewportSize({ width, height });
      const items = PRODUCTS.filter((product) => product.active)
        .slice(0, 10)
        .map(({ code, description, unit, listPriceCents }) => ({
          productCode: code,
          description,
          unit,
          unitPriceCents: listPriceCents,
          quantity: 1,
          subtotalCents: listPriceCents,
        }));
      const id = orders.seed({
        status: "DRAFT",
        contentVersion: 11,
        customer: {
          code: "C0001",
          legalName: "Construtora Maracatu Ltda",
          status: "ATIVO",
        },
        items,
        totalCents: items.reduce((sum, item) => sum + item.subtotalCents, 0),
        availableCents: 2_200_000,
      });
      await page.goto(`/pedidos/${id}/editar`);
      await expect(itemRows(page)).toHaveCount(10);
      await page.evaluate(() => {
        window.scrollTo(0, document.body.scrollHeight);
      });
      orders.changeElsewhere(id, 7);

      const last = items.at(-1);
      const lastLine = page.getByRole("textbox", {
        name: `Quantidade de ${last?.description ?? ""}`,
      });
      await lastLine.fill("8");
      await lastLine.press("Enter");

      const message = page.getByRole("alert");
      await expect(message).toContainText("O pedido mudou em outra aba");
      await expect(
        page.getByRole("textbox", {
          name: `Quantidade de ${items[0]?.description ?? ""}`,
        }),
      ).toHaveValue("7");
      await expect(lastLine).toHaveValue("1");
      await expect(message).toBeInViewport();
      // Still in view while the person scrolls after the reload.
      await page.evaluate(() => {
        window.scrollTo(0, document.body.scrollHeight / 2);
      });
      await expect(message).toBeInViewport();
      // Not under the phone header, which is sticky too.
      const banner = page.getByRole("banner");
      if ((await banner.count()) > 0) {
        const header = await banner.boundingBox();
        const box = await message.boundingBox();
        expect(box?.y ?? 0).toBeGreaterThanOrEqual(
          (header?.y ?? 0) + (header?.height ?? 0),
        );
      }

      await message.getByRole("button", { name: "Fechar" }).click();
      await expect(message).toHaveCount(0);
    });
  }

  test("cancels the draft with a reason and goes to the customer's profile", async ({
    page,
  }) => {
    const orders = await newDraft(page);

    await page.getByRole("button", { name: "Cancelar rascunho" }).click();
    await page
      .getByRole("textbox", { name: "Motivo do cancelamento" })
      .fill("Cliente desistiu");
    await page.getByRole("button", { name: "Confirmar cancelamento" }).click();

    await expect(page).toHaveURL(/\/clientes\/C0001$/);
    await expect(page.getByText("Rascunho cancelado.")).toBeVisible();
    expect([...orders.orders.values()][0]?.status).toBe("CANCELLED");
  });

  test("an order that is not a draft is read-only", async ({ page }) => {
    const orders = await openAs(page, "SELLER", "/clientes");
    const id = orders.seed({
      status: "CREDIT_BLOCKED",
      contentVersion: 3,
      customer: {
        code: "C0001",
        legalName: "Construtora Maracatu Ltda",
        status: "ATIVO",
      },
      items: [
        {
          productCode: "P0012",
          description: "Cabo flexível 2,5 mm² 750 V",
          unit: "rolo 100 m",
          unitPriceCents: 28_990,
          quantity: 20,
          subtotalCents: 579_800,
        },
      ],
      totalCents: 579_800,
      availableCents: 2_200_000,
    });

    await page.goto(`/pedidos/${id}/editar`);

    await expect(
      page.getByRole("heading", { level: 1, name: "Pedido" }),
    ).toBeVisible();
    await expect(
      page.getByText("Só o rascunho pode ser editado"),
    ).toBeVisible();
    await expect(page.getByRole("textbox")).toHaveCount(0);
    await expect(productSearch(page)).toHaveCount(0);
    // "Cancelar pedido" is S2-08's action for a blocked order, not a draft edit.
    await expect(
      page.getByRole("button", { name: /Remover|Cancelar rascunho/ }),
    ).toHaveCount(0);
  });

  test("another seller's draft is not found", async ({ page }) => {
    await openAs(
      page,
      "SELLER",
      "/pedidos/0d1e2f3a-4b5c-4d6e-8f70-112233445566/editar",
    );

    await expect(page.getByText("Pedido não encontrado")).toBeVisible();
  });

  test("finance gets the no-access page and no Novo pedido", async ({
    page,
  }) => {
    await openAs(page, "FINANCE", "/pedidos/novo");

    await expect(
      page.getByRole("heading", {
        level: 1,
        name: "Você não tem acesso a esta página",
      }),
    ).toBeVisible();
    await expect(page.getByRole("link", { name: "Novo pedido" })).toHaveCount(
      0,
    );
  });

  test("has the send area, no orange button in the editor, and no accessibility violation", async ({
    page,
  }) => {
    await newDraft(page);
    await include(page, "P0012", 20);

    await expect(
      page.getByRole("region", { name: "Envio do pedido" }),
    ).toBeAttached();
    const orange = await page
      .getByRole("main")
      .getByRole("button")
      .evaluateAll(
        (buttons) =>
          buttons.filter(
            (button) =>
              /\bbg-accent\b/.test(button.className) &&
              // The send block of S2-07 has its own orange button.
              button.closest('section[aria-label="Envio ao ERP"]') === null,
          ).length,
      );
    expect(orange).toBe(0);
    await expectNoViolations(page);
  });

  test("on a wide screen the summary stays in view while scrolling", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await newDraft(page);
    for (const product of PRODUCTS.filter((p) => p.active).slice(0, 8)) {
      await include(page, product.code, 1);
    }

    await page.mouse.wheel(0, 2_000);
    const summary = page.getByRole("complementary", {
      name: "Resumo do pedido",
    });
    await expect(summary).toBeInViewport();
    await expect(
      page.getByRole("region", { name: "Total e disponível" }),
    ).toBeHidden();
  });

  test("at 390 px: no horizontal scroll, the table fits, and the strip stays above the tabs", async ({
    page,
  }) => {
    await newDraft(page);
    await page.setViewportSize({ width: 390, height: 844 });
    for (const product of PRODUCTS.filter((p) => p.active).slice(0, 6)) {
      await include(page, product.code, 1);
    }

    await expectNoHorizontalScroll(page);
    await expectTablesToFit(page);
    // Task owner, 2026-12-04: "Remover" broke into "Rem / over" at 390 px.
    const removeButtons = page.getByRole("button", { name: /^Remover / });
    await expect(removeButtons).toHaveCount(6);
    const lines = await removeButtons.evaluateAll((buttons) =>
      buttons.map((button) => {
        const range = document.createRange();
        range.selectNodeContents(button);
        return new Set(
          [...range.getClientRects()].map((rect) => Math.round(rect.top)),
        ).size;
      }),
    );
    expect(lines).toEqual([1, 1, 1, 1, 1, 1]);
    const strip = page.getByRole("region", { name: "Total e disponível" });
    const tabs = page.getByRole("navigation", { name: "Abas" });
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(strip).toBeInViewport();
    const stripBox = await strip.boundingBox();
    const tabsBox = await tabs.boundingBox();
    expect(stripBox).not.toBeNull();
    expect(tabsBox).not.toBeNull();
    if (stripBox && tabsBox) {
      expect(stripBox.y + stripBox.height).toBeLessThanOrEqual(tabsBox.y);
    }

    // At the end of the page the strip sits after the content, covering none.
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    const sendArea = page.getByRole("region", { name: "Envio do pedido" });
    const summaryBox = await page
      .getByRole("complementary", { name: "Resumo do pedido" })
      .boundingBox();
    const endStrip = await strip.boundingBox();
    expect(summaryBox && endStrip).toBeTruthy();
    if (summaryBox && endStrip) {
      expect(summaryBox.y + summaryBox.height).toBeLessThanOrEqual(endStrip.y);
    }
    await expect(sendArea).toBeAttached();
    await expectNoViolations(page);
  });
});
