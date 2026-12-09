import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

import {
  BLOCKED_SUMMARY_PATH,
  PASSWORD,
  PEOPLE,
  simulateApi,
} from "./support/simulated-api";

test("does not request or renew again during 20 idle minutes", async ({
  page,
}) => {
  await page.clock.install();
  const api = await simulateApi(page);
  api.blockedSummary = {
    count: 4,
    totalCents: 6_130_000,
    bySeller: [
      { sellerName: "Patrícia", count: 2, totalCents: 4_100_000 },
      { sellerName: "Carlos", count: 2, totalCents: 2_030_000 },
    ],
    generatedAt: "2026-12-02T12:00:00.000Z",
  };

  await page.goto("/");
  await page.getByLabel("E-mail").fill(PEOPLE.SALES_MANAGER.email);
  await page.getByLabel("Senha", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(
    page.getByRole("heading", { name: "Portal de pedidos" }),
  ).toBeVisible();
  await expect(page.getByText("API online")).toBeVisible();

  const summaryRequests = () => api.of(BLOCKED_SUMMARY_PATH);
  await expect
    .poll(summaryRequests, { message: "initial blocked-summary GET" })
    .toHaveLength(1);
  expect(summaryRequests()[0]?.method).toBe("GET");
  expect(summaryRequests()[0]?.authorization).toBe("Bearer access-1");
  await expect(page.getByText("R$ 61.300,00")).toBeVisible();

  await page.clock.runFor("20:00");

  expect(summaryRequests()).toHaveLength(1);
  expect(api.of("/api/v1/auth/refresh")).toHaveLength(0);
});

test("paginates the seller breakdown by keyboard", async ({ page }) => {
  const api = await simulateApi(page);
  const sellerNames = Array.from(
    { length: 51 },
    (_, index) => `Vendedor ${index + 1}`,
  );
  api.blockedSummary = {
    count: 102,
    totalCents: 5_100_000,
    bySeller: sellerNames.map((sellerName) => ({
      sellerName,
      count: 2,
      totalCents: 100_000,
    })),
    generatedAt: "2026-12-02T12:00:00.000Z",
  };

  await page.goto("/");
  await page.getByLabel("E-mail").fill(PEOPLE.SALES_MANAGER.email);
  await page.getByLabel("Senha", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page.getByText("API online")).toBeVisible();

  const card = page.getByRole("region", {
    name: "Pedidos bloqueados por crédito",
  });
  const sellers = card.getByRole("rowheader");
  const total = card.getByText("R$ 51.000,00", { exact: true });
  const nextPage = card.getByRole("button", { name: "Próxima página" });
  const previousPage = card.getByRole("button", { name: "Página anterior" });
  await expect(sellers).toHaveText(sellerNames.slice(0, 50));
  await expect(total).toBeVisible();
  expect(api.of(BLOCKED_SUMMARY_PATH)).toHaveLength(1);
  await expect(nextPage).toBeVisible();

  const accessibility = new AxeBuilder({ page }).withTags([
    "wcag2a",
    "wcag2aa",
    "wcag21a",
    "wcag21aa",
  ]);
  expect((await accessibility.analyze()).violations).toEqual([]);
  const requestCount = api.calls.length;

  const signOut = page.getByRole("button", { name: "Sair", exact: true });
  await signOut.focus();
  await page.keyboard.press("Tab");
  await expect(nextPage).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(sellers).toHaveText(["Vendedor 51"]);
  await expect(total).toBeVisible();
  expect(api.calls).toHaveLength(requestCount);
  expect((await accessibility.analyze()).violations).toEqual([]);

  await signOut.focus();
  await page.keyboard.press("Tab");
  await expect(previousPage).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(sellers).toHaveText(sellerNames.slice(0, 50));
  await expect(total).toBeVisible();
  expect(api.calls).toHaveLength(requestCount);
});
