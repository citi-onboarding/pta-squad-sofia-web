import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

import { PASSWORD, PEOPLE, simulateApi } from "./support/simulated-api";
import { simulateContractProposals } from "./support/simulated-contract-proposals";
import {
  SIX_CONTRACTS,
  simulateContracts,
} from "./support/simulated-contracts";

// S3-16: the contract notices block against the simulated API (spec: contracts).
type Role = keyof typeof PEOPLE;

const TITLE = "Avisos de contrato";
const [IPOJUCA, SOBRAL] = SIX_CONTRACTS;

async function openAs(page: Page, role: Role, path = "/") {
  let signedIn: Role | null = null;
  await simulateApi(page);
  const contracts = await simulateContracts(page, () => signedIn);
  (await simulateContractProposals(page, () => signedIn)).queue = [];
  contracts.notices = [IPOJUCA, SOBRAL];
  await page.goto(path);
  signedIn = role;
  await page.getByLabel("E-mail").fill(PEOPLE[role].email);
  await page.getByLabel("Senha", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page).not.toHaveURL(/\/entrar/);
  return contracts;
}

const block = (page: Page) => page.getByRole("region", { name: TITLE });

test.describe("contract notices for the sales manager", () => {
  test("shows the notices on the home and handles one", async ({ page }) => {
    const contracts = await openAs(page, "SALES_MANAGER");

    await expect(block(page)).toBeVisible();
    await expect(block(page).getByRole("listitem")).toHaveCount(2);
    await expect(block(page)).toContainText("Prazo de aviso vencido");
    await expect(block(page)).toContainText("Avisar até 15/12/2026");

    await block(page)
      .getByRole("listitem")
      .filter({ hasText: "Ipojuca" })
      .getByRole("button", { name: /Marcar como tratado/ })
      .click();

    await expect(block(page).getByRole("listitem")).toHaveCount(1);
    await expect(block(page)).not.toContainText("Ipojuca");
    expect(contracts.handled).toEqual([IPOJUCA.id]);
  });

  test("goes to the contracts and shows the block there", async ({ page }) => {
    await openAs(page, "SALES_MANAGER");

    await block(page).getByRole("link", { name: "Ver contratos" }).click();

    await expect(page).toHaveURL(/\/contratos$/);
    await expect(block(page)).toBeVisible();
  });

  test("has no accessibility violations", async ({ page }) => {
    await openAs(page, "SALES_MANAGER");
    await expect(block(page)).toBeVisible();

    const { violations } = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();

    expect(violations).toEqual([]);
  });

  test.describe("on a 390 px phone", () => {
    test.use({ viewport: { width: 390, height: 800 } });

    test("does not scroll sideways", async ({ page }) => {
      await openAs(page, "SALES_MANAGER");
      await expect(block(page)).toBeVisible();

      const overflow = await page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
    });
  });
});

for (const role of ["SELLER", "FINANCE"] as const) {
  test(`${role} sees no notice and never asks for one`, async ({ page }) => {
    const contracts = await openAs(page, role);

    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(block(page)).toHaveCount(0);
    expect(contracts.noticeCalls).toEqual([]);
  });
}
