import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

import { PASSWORD, PEOPLE, simulateApi } from "./support/simulated-api";

// Fictitious orders in the shape of the API change add-finance-approval.
const ORDER_ID = "5b0f3c1e-7a2d-4c8e-9f61-2d4b8a7c9e10";
const LATE_ID = "8c1d2e3f-4a5b-4c6d-8e7f-9a0b1c2d3e4f";

function entry(overrides: object = {}) {
  return {
    orderId: ORDER_ID,
    customer: { code: "C-1042", legalName: "Construtora Maracatu Ltda" },
    seller: {
      id: "3f2e1d0c-9b8a-4766-8554-4332a1b0c9d8",
      name: "Patrícia Lins",
    },
    totalCents: 2_350_000,
    availableCreditCents: 2_200_000,
    excessCents: 150_000,
    justification:
      "Cliente pagou o título 4471 hoje, comprovante no e-mail do financeiro",
    decisionDueAt: "2025-12-10T02:59:59.000Z",
    overdue: false,
    returnReason: null,
    ...overrides,
  };
}

const LATE = entry({
  orderId: LATE_ID,
  customer: { code: "C-2001", legalName: "Elétrica Frevo" },
  decisionDueAt: "2025-12-05T02:59:59.000Z",
  overdue: true,
  returnReason: "Aprovação vencida",
});

async function signIn(
  page: Page,
  role: keyof typeof PEOPLE,
  path: string,
  routes?: (page: Page) => Promise<void>,
) {
  const api = await simulateApi(page);
  // Registered after the simulated API, so these answers win.
  await routes?.(page);
  await page.goto(path);
  await page.getByLabel("E-mail").fill(PEOPLE[role].email);
  await page.getByLabel("Senha", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Entrar" }).click();
  return api;
}

async function serveQueue(page: Page) {
  let decided = false;
  await page.route(/:3001\/api\/v1\/approvals$/, (route) =>
    route.fulfill({ json: decided ? [LATE] : [entry(), LATE] }),
  );
  await page.route(/:3001\/api\/v1\/approvals\/[^/]+\/approve$/, (route) => {
    decided = true;
    return route.fulfill({
      json: {
        orderId: ORDER_ID,
        status: "SENT_TO_ERP",
        erpOrderNumber: 70415,
        erpTotalCents: 2_350_000,
        credit: null,
        reason: null,
        message: null,
      },
    });
  });
}

async function expectNoViolations(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(violations).toEqual([]);
}

test.describe("finance approval", () => {
  test("finance decides from the queue", async ({ page }) => {
    await signIn(page, "FINANCE", "/aprovacoes", serveQueue);

    await expect(
      page.getByRole("heading", { level: 1, name: "Aprovações" }),
    ).toBeVisible();
    await expect(page.getByText("Construtora Maracatu Ltda")).toBeVisible();
    await expect(page.getByText("Atrasado")).toBeVisible();
    await expect(page.getByText("Aprovação vencida")).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Aprovações" }).first(),
    ).toBeVisible();
    await expectNoViolations(page);

    const approve = page.getByRole("button", {
      name: "Aprovar o pedido de Construtora Maracatu Ltda",
    });
    await approve.click();
    const dialog = page.getByRole("dialog", { name: /Aprovar o pedido/ });
    await expect(
      dialog.getByText("Aprovar o pedido de R$ 23.500,00, válido por 24 h"),
    ).toBeVisible();
    await expect(dialog.getByRole("textbox")).toHaveCount(0);
    await expectNoViolations(page);

    // The focus stays in the dialog, and Esc gives it back to the button.
    for (let step = 0; step < 4; step += 1) await page.keyboard.press("Tab");
    expect(
      await dialog.evaluate((node) => node.contains(document.activeElement)),
    ).toBe(true);
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(approve).toBeFocused();

    await approve.click();
    await dialog.getByRole("button", { name: "Aprovar", exact: true }).click();
    await expect(
      page.getByText("Pedido aprovado e enviado ao ERP · nº 70415"),
    ).toBeVisible();
    await expect(page.getByText("Construtora Maracatu Ltda")).toBeHidden();
  });

  test("the refusal asks for a reason", async ({ page }) => {
    await signIn(page, "FINANCE", "/aprovacoes", serveQueue);

    await page
      .getByRole("button", {
        name: "Recusar o pedido de Construtora Maracatu Ltda",
      })
      .click();
    const dialog = page.getByRole("dialog", { name: /Recusar o pedido/ });
    await expect(dialog.getByLabel("Motivo da recusa")).toBeFocused();
    await dialog.getByRole("button", { name: "Recusar", exact: true }).click();
    await expect(
      dialog.getByText("Escreva pelo menos 10 caracteres."),
    ).toBeVisible();
    await expectNoViolations(page);
  });

  test("the seller forwards a blocked order from its page", async ({
    page,
  }) => {
    let forwarded = false;
    const order = () => ({
      id: ORDER_ID,
      status: forwarded ? "AWAITING_FINANCE" : "CREDIT_BLOCKED",
      contentVersion: 2,
      customer: {
        code: "C-1042",
        legalName: "Construtora Maracatu Ltda",
        status: "ATIVO",
      },
      items: [],
      totalCents: 2_350_000,
      availableCents: 2_200_000,
      approval: forwarded
        ? {
            decision: null,
            validUntil: null,
            decisionDueAt: "2025-12-10T02:59:59.000Z",
            decisionReason: null,
          }
        : null,
    });
    await signIn(page, "SELLER", `/pedidos/${ORDER_ID}/editar`, async (p) => {
      await p.route(new RegExp(`:3001/api/v1/orders/${ORDER_ID}$`), (route) =>
        route.fulfill({ json: order() }),
      );
      await p.route(
        new RegExp(`:3001/api/v1/orders/${ORDER_ID}/forward$`),
        (route) => {
          forwarded = true;
          return route.fulfill({
            json: { orderId: ORDER_ID, status: "AWAITING_FINANCE" },
          });
        },
      );
    });

    await page
      .getByRole("button", { name: "Encaminhar ao financeiro" })
      .click();
    await page
      .getByLabel("Justificativa")
      .fill("Cliente pagou o título 4471 hoje, comprovante enviado");
    await page.getByRole("button", { name: "Enviar ao financeiro" }).click();

    await expect(page.getByText(/decisão esperada até 09\/12/)).toBeVisible();
  });

  test("a seller has no approvals", async ({ page }) => {
    await signIn(page, "SELLER", "/aprovacoes");

    await expect(
      page.getByRole("heading", {
        level: 1,
        name: "Você não tem acesso a esta página",
      }),
    ).toBeVisible();
    await expect(page.getByRole("link", { name: "Aprovações" })).toHaveCount(0);
  });
});
