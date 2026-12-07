import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

import { simulateCustomers } from "./support/simulated-customers";
import { PASSWORD, PEOPLE, simulateApi } from "./support/simulated-api";
import { simulateOrders } from "./support/simulated-orders";
import type { SendOutcome } from "./support/simulated-orders";

// S2-07: the send block on the order page, against the simulated API.
async function openDraft(page: Page, outcomes: SendOutcome[]) {
  await simulateApi(page);
  await simulateCustomers(page);
  const orders = await simulateOrders(page);
  orders.sendOutcomes.push(...outcomes);
  const id = orders.seed({
    status: "DRAFT",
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
  await page.getByLabel("E-mail").fill(PEOPLE.SELLER.email);
  await page.getByLabel("Senha", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(
    page.getByRole("region", { name: "Envio ao ERP" }),
  ).toBeVisible();
  return orders;
}

async function expectNoViolations(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(violations).toEqual([]);
}

const sendBlock = (page: Page) =>
  page.getByRole("region", { name: "Envio ao ERP" });

test.describe("send order", () => {
  test("sends with success and shows the ERP number", async ({ page }) => {
    const orders = await openDraft(page, ["sent"]);
    await expectNoViolations(page);

    await sendBlock(page)
      .getByRole("button", { name: "Enviar ao ERP" })
      .click();

    await expect(sendBlock(page)).toContainText("nº 4821");
    expect(orders.sends).toEqual(["submit"]);
    await expectNoViolations(page);
  });

  test("a price that changed asks for confirmation, then sends", async ({
    page,
  }) => {
    const orders = await openDraft(page, ["price-changed", "sent"]);

    await sendBlock(page)
      .getByRole("button", { name: "Enviar ao ERP" })
      .click();
    await expect(sendBlock(page)).toContainText("1 item mudou de preço");
    expect(orders.sends).toEqual(["submit"]);
    await expectNoViolations(page);

    await sendBlock(page)
      .getByRole("button", { name: "Confirmar e enviar" })
      .click();
    await expect(sendBlock(page)).toContainText("nº 4821");
    expect(orders.sends).toEqual(["submit", "submit"]);
  });

  test("blocked by credit: shows the limit and lets the seller edit", async ({
    page,
  }) => {
    const orders = await openDraft(page, ["credit-blocked"]);

    await sendBlock(page)
      .getByRole("button", { name: "Enviar ao ERP" })
      .click();
    await expect(sendBlock(page)).toContainText("Bloqueado por crédito");
    await expect(sendBlock(page)).toContainText("Limite disponível");
    await expectNoViolations(page);

    await sendBlock(page)
      .getByRole("button", { name: "Editar pedido" })
      .click();
    await expect(
      sendBlock(page).getByRole("button", { name: "Enviar ao ERP" }),
    ).toBeVisible();
    expect(orders.sends).toEqual(["submit", "edit"]);
  });

  test("a send error can be retried", async ({ page }) => {
    const orders = await openDraft(page, ["send-error", "sent"]);

    await sendBlock(page)
      .getByRole("button", { name: "Enviar ao ERP" })
      .click();
    await expect(sendBlock(page)).toContainText("Erro de envio");
    await expect(sendBlock(page)).toContainText("O ERP não respondeu.");
    await expectNoViolations(page);

    await sendBlock(page)
      .getByRole("button", { name: "Tentar de novo" })
      .click();
    await expect(sendBlock(page)).toContainText("nº 4821");
    expect(orders.sends).toEqual(["submit", "retry"]);
  });
});
