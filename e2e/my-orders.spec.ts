import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

import { simulateCustomers } from "./support/simulated-customers";
import { PASSWORD, PEOPLE, simulateApi } from "./support/simulated-api";
import {
  CARLOS,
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

// The page, every table (and the area around it), the panel, and anything that
// scrolls by itself: none may be wider than its box.
async function expectNothingScrollsSideways(page: Page) {
  const offenders = await page.evaluate(() => {
    const found: string[] = [];
    const wide = (element: Element, label: string) => {
      if (element.scrollWidth > element.clientWidth + 1) {
        found.push(`${label}: ${element.scrollWidth} > ${element.clientWidth}`);
      }
    };
    wide(document.documentElement, "page");
    for (const table of document.querySelectorAll("table")) {
      const label = `table "${table.querySelector("caption")?.textContent ?? ""}"`;
      const area = table.parentElement ?? document.body;
      wide(area, `${label} area`);
      if (table.getBoundingClientRect().width > area.clientWidth + 1) {
        found.push(`${label} is wider than its area`);
      }
    }
    for (const panel of document.querySelectorAll('[role="dialog"]')) {
      wide(panel, "panel");
    }
    for (const element of document.querySelectorAll("body *")) {
      const { overflowX } = getComputedStyle(element);
      if (overflowX === "auto" || overflowX === "scroll") {
        wide(element, `${element.tagName.toLowerCase()} that scrolls`);
      }
    }
    return found;
  });
  expect(offenders).toEqual([]);
}

// Each table of the open panel, at its narrowest, must need at least this much
// less than the width it has: a few pixels are not a margin, because fonts
// differ between systems (the Linux CI drew 5 px wider than Windows).
const PANEL_MARGIN = 16;

async function expectPanelTablesWithMargin(page: Page) {
  const short = await page.getByRole("dialog").evaluate((dialog, margin) => {
    const found: string[] = [];
    for (const table of dialog.querySelectorAll("table")) {
      const area = table.parentElement!;
      const style = getComputedStyle(area);
      const has =
        area.clientWidth -
        parseFloat(style.paddingLeft) -
        parseFloat(style.paddingRight);
      const width = table.style.width;
      table.style.width = "min-content";
      const needs = table.getBoundingClientRect().width;
      table.style.width = width;
      if (needs > has - margin) {
        const name = table.querySelector("caption")?.textContent ?? "";
        found.push(`table "${name}" needs ${needs} of ${has}`);
      }
    }
    return found;
  }, PANEL_MARGIN);
  expect(short).toEqual([]);
}

// The words of the text that are broken across two lines.
function brokenWords(page: Page, text: string) {
  return page.evaluate((whole) => {
    const walker = document.createTreeWalker(
      document.body,
      NodeFilter.SHOW_TEXT,
    );
    const found: string[] = [];
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const content = node.textContent ?? "";
      if (!content.includes(whole)) continue;
      const element = node.parentElement;
      if (!element || element.getClientRects().length === 0) continue;
      let start = content.indexOf(whole);
      for (const word of whole.split(" ")) {
        const range = document.createRange();
        range.setStart(node, start);
        range.setEnd(node, start + word.length);
        if (range.getClientRects().length !== 1) found.push(word);
        start += word.length + 1;
      }
    }
    return found;
  }, text);
}

// Each word of the text is on one line: a word broken in two has two boxes.
async function expectWordsWhole(page: Page, text: string) {
  expect(await brokenWords(page, text)).toEqual([]);
}

// Chrome reports a focused element inside an aria-hidden part only while its
// accessibility tree is on, as with DevTools open or a screen reader.
async function watchHiddenFocus(page: Page) {
  const warnings: string[] = [];
  const session = await page.context().newCDPSession(page);
  await session.send("Log.enable");
  await session.send("Accessibility.enable");
  session.on("Log.entryAdded", ({ entry }) => {
    if (entry.text.includes("Blocked aria-hidden")) warnings.push(entry.text);
  });
  page.on("console", (message) => {
    if (message.text().includes("Blocked aria-hidden")) {
      warnings.push(message.text());
    }
  });
  return warnings;
}

// Nothing blocked, and nothing hidden from assistive technology that a person
// could reach.
async function expectPageFree(page: Page) {
  const blocked = await page.evaluate(() => {
    const reachable =
      'a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"])';
    return [
      ...[...document.querySelectorAll("[inert], [data-base-ui-inert]")].map(
        (element) => `${element.tagName} ${element.id} is blocked`,
      ),
      ...[...document.querySelectorAll('[aria-hidden="true"]')]
        .filter((element) => element.querySelector(reachable))
        .map((element) => `${element.tagName} ${element.id} is aria-hidden`),
    ];
  });
  expect(blocked).toEqual([]);
}

const title = (page: Page, name = "Meus pedidos") =>
  page.getByRole("heading", { level: 1, name, exact: true });
// "Pedidos" for the manager and finance on every seller (S3-15).
const list = (page: Page) =>
  page.getByRole("table", { name: /^(Meus pedidos|Pedidos)$/ });
const rows = (page: Page) => list(page).locator("tbody tr");
const rowOf = (page: Page, text: string) =>
  rows(page).filter({ hasText: text });
const panel = (page: Page, name: string) => page.getByRole("dialog", { name });
const PHONE = { width: 390, height: 844 };
const invoicedButton = (page: Page) =>
  rowOf(page, "70398").getByRole("button", { name: /Construtora Maracatu/ });
const tabArea = (page: Page, path: string) =>
  page.locator(`nav[aria-label="Abas"] a[href="${path}"]`);

test.describe("my orders", () => {
  test("Lista: one's own orders, newest first, with the last sync", async ({
    page,
  }) => {
    await openAs(page, "SELLER", "/pedidos");

    await expect(title(page)).toBeVisible();
    await expect(
      page.getByRole("main").getByText("Atualizado em 01/12/2026, 07:50"),
    ).toBeVisible();
    await expect(rows(page)).toHaveCount(4);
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
    await expect(rows(page)).toHaveCount(4);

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

  test("Só os meus: after Fernanda signs out, Patrícia never sees the other sellers' orders", async ({
    page,
  }) => {
    await openAs(page, "SALES_MANAGER", "/pedidos");
    await expect(rowOf(page, CARLOS.name)).toBeVisible();

    // Within the same page, so only the sign-out may clear what was kept.
    await page.getByRole("button", { name: "Sair" }).first().click();
    await signIn(page, "SELLER");
    await page
      .getByRole("navigation", { name: "Menu" })
      .getByRole("link", { name: "Meus pedidos" })
      .click();

    await expect(title(page)).toBeVisible();
    await expect(rows(page)).toHaveCount(4);
    await expect(list(page)).not.toContainText("Frevo");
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

  test("Lista no celular: Cliente, Total, and Status, with the details and Continuar under the customer", async ({
    page,
  }) => {
    await page.setViewportSize(PHONE);
    await openAs(page, "SELLER", "/pedidos");
    await expect(rows(page)).toHaveCount(4);

    await expect(list(page).locator("thead th:visible")).toHaveText([
      "Cliente",
      "Total",
      "Status",
    ]);
    const boaVista = rowOf(page, "Supermercado Boa Vista").getByRole(
      "rowheader",
    );
    await expect(boaVista.getByText("C0004")).toBeVisible();
    await expect(boaVista.getByText("27/11/2026")).toBeVisible();
    await expect(
      rowOf(page, "70412").getByRole("rowheader").getByText("70412"),
    ).toBeVisible();
    await expectWordsWhole(page, "Supermercado Boa Vista Ltda");

    const draft = rowOf(page, "Comercial Surubim");
    const continuar = draft.getByRole("button", { name: "Continuar" });
    await expect(continuar).toHaveCount(1);
    await expect(draft.getByRole("rowheader")).toContainText("Continuar");
    await expectWordsWhole(page, "Continuar");
    // On a line of its own, under the code and the date.
    const details = await draft
      .getByRole("rowheader")
      .getByText("C0002")
      .boundingBox();
    const action = await continuar.boundingBox();
    expect(action!.y).toBeGreaterThanOrEqual(details!.y + details!.height);
  });

  test("Nome com palavra longa: at 360 px a word that does not fit breaks, the others stay whole, and nothing scrolls sideways", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    const myOrders = await openAs(page, "SELLER", "/pedidos");
    await expect(rows(page)).toHaveCount(4);
    const [model] = myOrders.orders.SELLER;
    myOrders.orders.SELLER.push({
      ...model!,
      id: "5ab18fa7-ce4d-4c3f-9b6d-af7a8b9cadb6",
      status: "SENT_TO_ERP",
      customer: {
        code: "C0005",
        legalName: "Eletrometalúrgica Nordestina Ltda",
        status: "ATIVO",
      },
      totalCents: 15_000_000,
      erpOrderNumber: 70_455,
    });
    await page.reload();

    await expect(rowOf(page, "R$ 150.000,00")).toContainText(
      "Eletrometalúrgica Nordestina Ltda",
    );
    await expectNothingScrollsSideways(page);
    const broken = await brokenWords(page, "Eletrometalúrgica Nordestina Ltda");
    expect(broken).not.toContain("Nordestina");
    expect(broken).not.toContain("Ltda");
  });

  test("from 1024 px the list keeps every column, and the details only there", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1024, height: 800 });
    await openAs(page, "SELLER", "/pedidos");
    await expect(rows(page)).toHaveCount(4);

    await expect(list(page).locator("thead th:visible")).toHaveText([
      "Cliente",
      "Data",
      "Total",
      "Status",
      "Nº do ERP",
      "Ações",
    ]);
    const boaVista = rowOf(page, "Supermercado Boa Vista");
    await expect(
      boaVista.getByRole("rowheader").getByText("27/11/2026"),
    ).toBeHidden();
    await expect(
      boaVista.getByRole("cell", { name: "27/11/2026" }),
    ).toBeVisible();
    const draft = rowOf(page, "Comercial Surubim");
    await expect(draft.getByRole("button", { name: "Continuar" })).toHaveCount(
      1,
    );
    await expect(
      draft.getByRole("rowheader").getByRole("button", { name: "Continuar" }),
    ).toHaveCount(0);
  });

  for (const width of [360, 375, 390]) {
    test(`Celular at ${String(width)} px: nothing on the list or in the panel scrolls sideways, and the panel's tables keep a margin`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 800 });
      await openAs(page, "SELLER", "/pedidos");
      await expect(rows(page)).toHaveCount(4);
      await expectNothingScrollsSideways(page);

      for (const erp of ["70398", "70412"]) {
        await rowOf(page, erp)
          .getByRole("button", { name: /Construtora Maracatu/ })
          .click();
        const detail = panel(page, "Construtora Maracatu Ltda");
        await expect(
          detail.getByRole("table", { name: "Itens do pedido" }),
        ).toBeVisible();
        await expectNothingScrollsSideways(page);
        await expectPanelTablesWithMargin(page);
        await page.keyboard.press("Escape");
        await expect(detail).toHaveCount(0);
      }
    });
  }

  test("Painel por cima: the tab bar area is under the panel, and Fechar is not covered", async ({
    page,
  }) => {
    await page.setViewportSize(PHONE);
    await openAs(page, "SELLER", "/pedidos?status=INVOICED");
    await invoicedButton(page).click();
    const detail = panel(page, "Construtora Maracatu Ltda");
    await expect(detail).toBeVisible();

    const tab = (await tabArea(page, "/clientes").boundingBox())!;
    await page.mouse.click(tab.x + tab.width / 2, tab.y + tab.height / 2);

    await expect(detail).toBeVisible();
    await expect(page).toHaveURL(/\/pedidos\/[0-9a-f-]{36}\?status=INVOICED$/);
    await expect(tabArea(page, "/clientes")).not.toBeFocused();

    await detail
      .getByRole("button", { name: "Fechar" })
      .click({ timeout: 5000 });
    await expect(detail).toHaveCount(0);
    await expect(page).toHaveURL(/\/pedidos\?status=INVOICED$/);
  });

  const WAYS = [
    ["Escape", PHONE],
    ["Fechar", PHONE],
    ["the browser's back", PHONE],
    ["a click outside", { width: 1280, height: 800 }],
  ] as const;
  for (const [way, size] of WAYS) {
    test(`Página livre depois de fechar (${way}): focus in and back, nothing hidden or blocked, no warning`, async ({
      page,
    }) => {
      await page.setViewportSize(size);
      const warnings = await watchHiddenFocus(page);
      await openAs(page, "SELLER", "/pedidos");
      await expect(rows(page)).toHaveCount(4);

      await invoicedButton(page).click();
      const detail = panel(page, "Construtora Maracatu Ltda");
      await expect(detail).toBeVisible();
      await expect
        .poll(() =>
          detail.evaluate((element) =>
            element.contains(document.activeElement),
          ),
        )
        .toBe(true);

      if (way === "Escape") await page.keyboard.press("Escape");
      if (way === "Fechar") {
        await detail
          .getByRole("button", { name: "Fechar" })
          .click({ timeout: 5000 });
      }
      if (way === "the browser's back") await page.goBack();
      if (way === "a click outside") await page.mouse.click(200, 400);

      await expect(detail).toHaveCount(0);
      await expect(page).toHaveURL(/\/pedidos$/);
      await expect(invoicedButton(page)).toBeFocused();
      await expectPageFree(page);
      expect(warnings).toEqual([]);
    });
  }

  for (const width of [360, 390]) {
    test(`Outras tabelas como antes at ${String(width)} px: the títulos and the items keep the space after their last shown column`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 900 });
      await simulateApi(page);
      await simulateCustomers(page);
      const orders = await simulateOrders(page);
      await simulateMyOrders(page);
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
      // Only rows where hidden columns follow the last shown one: where the
      // last column itself is shown, it has no space after it since S2-01.
      const lastShownEdges = () =>
        page.evaluate(() =>
          [...document.querySelectorAll("tr")].flatMap((row) => {
            const shown = [...row.children].filter(
              (cell) => cell.getClientRects().length > 0,
            );
            const last = shown.at(-1);
            return last === undefined || last === row.lastElementChild
              ? []
              : [getComputedStyle(last).paddingRight];
          }),
        );

      await page.goto("/clientes/C0001");
      await signIn(page, "SELLER");
      await expect(page.getByRole("table").first()).toBeVisible();
      const titulos = await lastShownEdges();
      expect(titulos.length).toBeGreaterThan(1);
      expect(new Set(titulos)).toEqual(new Set(["16px"]));

      await page.goto(`/pedidos/${id}/editar`);
      await expect(page.getByRole("table").first()).toBeVisible();
      const items = await lastShownEdges();
      expect(items.length).toBeGreaterThan(1);
      expect(new Set(items)).toEqual(new Set(["16px"]));
    });
  }

  test("Atualizado uma vez: on a phone only the top bar has it; on a wide screen the list header has it", async ({
    page,
  }) => {
    await page.setViewportSize(PHONE);
    await openAs(page, "SELLER", "/pedidos");
    await expect(rows(page)).toHaveCount(4);

    await expect(
      page.getByText(/^Atualizado em /).filter({ visible: true }),
    ).toHaveCount(1);
    await expect(
      page.getByRole("main").getByText(/^Atualizado em /),
    ).toBeHidden();

    await page.setViewportSize({ width: 1280, height: 800 });
    await expect(
      page.getByRole("main").getByText(/^Atualizado em /),
    ).toBeVisible();
  });

  test("Acessibilidade: axe finds nothing at 390 px, with the panel closed and open", async ({
    page,
  }) => {
    await page.setViewportSize(PHONE);
    await openAs(page, "SELLER", "/pedidos");
    await expect(rows(page)).toHaveCount(4);
    await expectNoViolations(page);

    await invoicedButton(page).click();
    await expect(
      panel(page, "Construtora Maracatu Ltda").getByRole("table", {
        name: "Títulos gerados",
      }),
    ).toBeVisible();
    await expectNoViolations(page);
  });
});

// S3-15 (spec: orders): the manager and finance see every seller's orders,
// read only; the seller keeps only theirs; the administrator has no access.
test.describe("orders of every seller", () => {
  const menu = (page: Page) => page.getByRole("navigation", { name: "Menu" });
  const NO_ACCESS = "Você não tem acesso a esta página";

  test("Vendedor: only their orders, with no view, seller filter, or seller column", async ({
    page,
  }) => {
    const myOrders = await openAs(page, "SELLER", "/pedidos");

    await expect(title(page)).toBeVisible();
    await expect(rows(page)).toHaveCount(4);
    await expect(list(page)).not.toContainText(CARLOS.name);
    await expect(page.getByRole("group", { name: "Visão" })).toHaveCount(0);
    await expect(page.getByLabel("Vendedor", { exact: true })).toHaveCount(0);
    await expect(
      list(page).getByRole("columnheader", { name: "Vendedor" }),
    ).toHaveCount(0);
    expect(myOrders.lists.at(-1)?.has("scope")).toBe(false);
    expect(myOrders.sellerLists).toBe(0);
  });

  test("Gerente: every seller by default, filtered by seller and period in the address", async ({
    page,
  }) => {
    const myOrders = await openAs(page, "SALES_MANAGER", "/pedidos");

    await expect(title(page, "Pedidos")).toBeVisible();
    await expect(
      menu(page).getByRole("link", { name: "Pedidos" }),
    ).toBeVisible();
    await expect(rows(page)).toHaveCount(6);
    await expect(
      list(page).getByRole("columnheader", { name: "Vendedor" }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Todos os vendedores" }),
    ).toHaveAttribute("aria-pressed", "true");
    expect(myOrders.lists.at(-1)?.get("scope")).toBe("all");

    await page
      .getByLabel("Vendedor", { exact: true })
      .selectOption({ label: CARLOS.name });
    await expect(page).toHaveURL(
      new RegExp(`/pedidos\\?vendedor=${CARLOS.id}$`),
    );
    await expect(rows(page)).toHaveCount(1);
    await expect(rows(page)).toContainText("70300");

    await page
      .getByLabel("Vendedor", { exact: true })
      .selectOption({ label: "Todos os vendedores" });
    await page.getByLabel("De", { exact: true }).fill("2026-12-01");
    await page.getByLabel("Até", { exact: true }).fill("2026-12-02");
    await expect(page).toHaveURL(/\/pedidos\?de=2026-12-01&ate=2026-12-02$/);
    await expect(rows(page)).toHaveCount(3);
    expect(myOrders.lists.at(-1)?.get("from")).toBe("2026-12-01");
    expect(myOrders.lists.at(-1)?.get("to")).toBe("2026-12-02");

    await page.reload();
    await expect(page.getByLabel("De", { exact: true })).toHaveValue(
      "2026-12-01",
    );
    await expect(rows(page)).toHaveCount(3);

    await page.getByRole("button", { name: "Os meus" }).click();
    await expect(page).toHaveURL(/\/pedidos\?visao=meus$/);
    await expect(rows(page)).toHaveCount(1);
    await expect(rows(page)).toContainText("Elétrica Frevo");
    await expect(
      list(page).getByRole("columnheader", { name: "Vendedor" }),
    ).toHaveCount(0);
  });

  test("Gerente: another seller's order opens read only, and its edit address points back", async ({
    page,
  }) => {
    await openAs(page, "SALES_MANAGER", "/pedidos");

    await expect(
      rowOf(page, "Comercial Surubim").getByRole("button", {
        name: "Continuar",
      }),
    ).toHaveCount(0);
    await rowOf(page, "Comercial Surubim")
      .getByRole("button", { name: /Comercial Surubim/ })
      .click();
    const detail = panel(page, "Comercial Surubim Ltda");
    await expect(detail).toContainText(PEOPLE.SELLER.name);
    await expect(detail).toContainText("Somente leitura");
    await expect(
      detail.getByRole("link", { name: "Abrir pedido" }),
    ).toHaveCount(0);

    await page.goto(`/pedidos/${DRAFT_ID}/editar`);
    await expect(title(page, "Pedido de outro vendedor")).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Cancelar rascunho" }),
    ).toHaveCount(0);
    await page.getByRole("link", { name: "Ver o pedido" }).click();
    await expect(page).toHaveURL(new RegExp(`/pedidos/${DRAFT_ID}$`));
    await expect(panel(page, "Comercial Surubim Ltda")).toBeVisible();
  });

  test("Financeiro: Pedidos in the menu, every seller read only, and no new or edited order", async ({
    page,
  }) => {
    await openAs(page, "FINANCE", "/pedidos");

    await expect(title(page, "Pedidos")).toBeVisible();
    // Other tasks (S3-17) add finance items to the same menu: check that
    // Pedidos sits between Clientes and Aprovações, not the whole list.
    await expect(
      menu(page).getByRole("link", { name: "Pedidos", exact: true }),
    ).toBeVisible();
    const items = await menu(page).getByRole("link").allTextContents();
    expect(items.indexOf("Pedidos")).toBeGreaterThan(items.indexOf("Clientes"));
    expect(items.indexOf("Pedidos")).toBeLessThan(items.indexOf("Aprovações"));
    await expect(page.getByRole("link", { name: "Novo pedido" })).toHaveCount(
      0,
    );
    await expect(rows(page)).toHaveCount(6);
    await expect(page.getByRole("button", { name: "Os meus" })).toHaveCount(0);
    await expect(
      list(page).getByRole("button", { name: "Continuar" }),
    ).toHaveCount(0);

    await rowOf(page, "70412")
      .getByRole("button", { name: /Construtora Maracatu/ })
      .click();
    const detail = panel(page, "Construtora Maracatu Ltda");
    await expect(detail).toContainText(PEOPLE.SELLER.name);
    await expect(detail).toContainText("Somente leitura");

    for (const path of ["/pedidos/novo", `/pedidos/${SENT_ID}/editar`]) {
      await page.goto(path);
      await expect(title(page, NO_ACCESS)).toBeVisible();
    }
  });

  test("Administrador: no orders screen and no orders item", async ({
    page,
  }) => {
    await openAs(page, "ADMIN", "/pedidos");

    await expect(title(page, NO_ACCESS)).toBeVisible();
    await expect(
      menu(page).getByRole("link", { name: /pedidos/i }),
    ).toHaveCount(0);
    await page.goto(`/pedidos/${SENT_ID}`);
    await expect(title(page, NO_ACCESS)).toBeVisible();
  });

  for (const role of ["SALES_MANAGER", "FINANCE"] as const) {
    test(`${role} at 390 px: axe finds nothing and nothing scrolls sideways, with the panel closed and open`, async ({
      page,
    }) => {
      await page.setViewportSize(PHONE);
      await openAs(page, role, "/pedidos");
      await expect(rows(page)).toHaveCount(6);
      await expect(page.getByLabel("Vendedor", { exact: true })).toBeEnabled();
      await expectNothingScrollsSideways(page);
      await expectNoViolations(page);

      await rowOf(page, "70300")
        .getByRole("button", { name: /Elétrica Frevo/ })
        .click();
      await expect(panel(page, "Elétrica Frevo Ltda")).toContainText(
        CARLOS.name,
      );
      await expectNothingScrollsSideways(page);
      await expectNoViolations(page);
    });
  }
});
