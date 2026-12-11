import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

// Runs only against the real API, started locally with the seed accounts:
// E2E_API=real and E2E_SEED_PASSWORD set in the terminal (see README). CI skips
// it. The API accepts 10 sign-ins per minute per address: this file makes 5,
// and 1 refused attempt with an email that has no account, so no seed account
// gets locked.
const password = process.env.E2E_SEED_PASSWORD ?? "";

test.skip(
  process.env.E2E_API !== "real" || password === "",
  "Set E2E_API=real and E2E_SEED_PASSWORD to run against the real API.",
);
test.describe.configure({ mode: "serial" });
// Nothing that could hold the password leaves the run.
test.use({ screenshot: "off", trace: "off", video: "off" });

const ACCOUNTS = {
  SELLER: "vendedor@distrilux.test",
  SALES_MANAGER: "gerente@distrilux.test",
  FINANCE: "financeiro@distrilux.test",
  ADMIN: "admin@distrilux.test",
};

const heading = (page: Page, name: string) =>
  page.getByRole("heading", { level: 1, name });

async function signIn(page: Page, email: string, secret = password) {
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Senha", { exact: true }).fill(secret);
  await page.getByRole("button", { name: "Entrar" }).click();
}

test("refuses an email without an account with the generic message", async ({
  page,
}) => {
  await page.goto("/entrar");

  await signIn(page, "nobody@distrilux.test", "Wrong#Pass1");

  await expect(page.getByRole("status")).toHaveText(
    "E-mail ou senha incorretos.",
  );
});

test("seller: sign-in, tokens, reload, wrong role, and sign-out", async ({
  page,
}) => {
  await page.goto("/");
  await signIn(page, ACCOUNTS.SELLER);
  await expect(heading(page, "Início")).toBeVisible();
  await expect(page.getByRole("main").getByText("Vendedor")).toBeVisible();
  // S3-12: the seller's home shows the customers at risk instead of the API state.
  await expect(
    page.getByRole("region", { name: "Clientes em risco" }),
  ).toBeVisible();

  const stored = await page.evaluate(() => ({
    keys: Object.keys(window.sessionStorage),
    session: window.sessionStorage.getItem("distrilux.session") ?? "",
    local: window.localStorage.length,
    cookie: document.cookie,
  }));
  expect(stored.keys).toEqual(["distrilux.session"]);
  expect(Object.keys(JSON.parse(stored.session) as object).sort()).toEqual([
    "refreshToken",
    "refreshTokenExpiresAt",
  ]);
  expect(stored.local).toBe(0);
  expect(stored.cookie).toBe("");

  // A reload renews the session, and the API replaces the refresh token.
  await page.reload();
  await expect(heading(page, "Início")).toBeVisible();
  const renewed = await page.evaluate(
    () => window.sessionStorage.getItem("distrilux.session") ?? "",
  );
  expect(renewed).not.toBe(stored.session);

  await page.goto("/painel");
  await expect(
    heading(page, "Você não tem acesso a esta página"),
  ).toBeVisible();

  await page.getByRole("link", { name: "Voltar para a tela inicial" }).click();
  await page.getByRole("button", { name: "Sair" }).click();
  await expect(heading(page, "Entrar")).toBeVisible();
  expect(await page.evaluate(() => window.sessionStorage.length)).toBe(0);
  await page.goBack();
  await expect(heading(page, "Entrar")).toBeVisible();
});

test("sales manager: returns to the page asked and opens the reserved pages", async ({
  page,
}) => {
  await page.goto("/pedidos");
  await signIn(page, ACCOUNTS.SALES_MANAGER);

  await expect(
    heading(page, "Esta página ainda não está disponível"),
  ).toBeVisible();
  await expect(page).toHaveURL(/\/pedidos$/);
  await page.goto("/contratos");
  await expect(heading(page, "Contratos")).toBeVisible();
});

// The dashboard is the sales manager's only (S3-04, RN-08).
test("finance: no new order and no dashboard", async ({ page }) => {
  await page.goto("/pedidos/novo");
  await signIn(page, ACCOUNTS.FINANCE);

  await expect(
    heading(page, "Você não tem acesso a esta página"),
  ).toBeVisible();
  await page.goto("/painel");
  await expect(
    heading(page, "Você não tem acesso a esta página"),
  ).toBeVisible();
});

test("administrator: the home and its two screens", async ({ page }) => {
  await page.goto("/");
  await signIn(page, ACCOUNTS.ADMIN);

  await expect(heading(page, "Início")).toBeVisible();
  await page.getByRole("link", { name: "Carga do histórico" }).first().click();
  await expect(heading(page, "Carga do histórico")).toBeVisible();
  await page
    .getByRole("link", { name: "Sincronização com o ERP" })
    .first()
    .click();
  await expect(heading(page, "Sincronização com o ERP")).toBeVisible();
});

test("a new tab asks to sign in", async ({ page, context }) => {
  await page.goto("/");
  await signIn(page, ACCOUNTS.SELLER);
  await expect(heading(page, "Início")).toBeVisible();

  const other = await context.newPage();
  await other.goto("/");

  await expect(heading(other, "Entrar")).toBeVisible();
});
