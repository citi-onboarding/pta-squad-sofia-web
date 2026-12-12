import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

import { PASSWORD, PEOPLE, simulateApi } from "./support/simulated-api";

// The titles of the messages; each one may have a sentence below.
const REFUSED = "E-mail ou senha incorretos.";
const TOO_MANY = "Muitas tentativas.";
const EXPIRED = "Sua sessão expirou";
const NO_ACCESS = "Você não tem acesso a esta página";
type Role = keyof typeof PEOPLE;

async function signIn(page: Page, role: Role | null, password = PASSWORD) {
  const email = role ? PEOPLE[role].email : "nobody@example.com";
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Senha", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Entrar" }).click();
}

async function open(page: Page, role: Role, path = "/") {
  const api = await simulateApi(page);
  await page.goto(path);
  await signIn(page, role);
  await expect(page.getByRole("button", { name: "Sair" })).toBeVisible();
  return api;
}

async function expectNoViolations(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(violations).toEqual([]);
}

const heading = (page: Page, name: string) =>
  page.getByRole("heading", { level: 1, name });

test.describe("sign in", () => {
  test("takes the seller to the seller's home", async ({ page }) => {
    await open(page, "SELLER");

    await expect(heading(page, "Início")).toBeVisible();
    await expect(page.getByRole("main").getByText("Vendedor")).toBeVisible();
    await expect(page).toHaveURL(/\/$/);
  });

  test("returns to the address that was asked", async ({ page }) => {
    // /contratos stands for any page reserved to one role.
    await open(page, "SALES_MANAGER", "/contratos?status=aberto#lista");

    await expect(heading(page, "Contratos")).toBeVisible();
    await expect(page).toHaveURL(/\/contratos\?status=aberto#lista$/);
  });

  test("never leaves the portal for an address such as //example.com", async ({
    page,
    baseURL,
  }) => {
    await simulateApi(page);
    await page.goto(`${baseURL}//example.com`);
    await signIn(page, "SELLER");

    await expect(heading(page, "Início")).toBeVisible();
    expect(new URL(page.url()).origin).toBe(baseURL);
  });

  test("tells wrong credentials apart from nothing, erasing only the password", async ({
    page,
  }) => {
    await simulateApi(page);
    await page.goto("/entrar");

    await signIn(page, "SELLER", "wrong");

    await expect(page.getByRole("status")).toHaveText(REFUSED);
    await expect(page.getByLabel("Senha", { exact: true })).toHaveValue("");
    await expect(page.getByLabel("E-mail")).toHaveValue(PEOPLE.SELLER.email);
    await expect(page.getByLabel("Senha", { exact: true })).toBeFocused();
  });

  test("shows the too-many-attempts message from the fifth refusal", async ({
    page,
  }) => {
    const api = await simulateApi(page);
    await page.goto("/entrar");

    for (let refusal = 1; refusal <= 4; refusal += 1) {
      await signIn(page, "SELLER", "wrong");
      await expect(page.getByRole("status")).toHaveText(REFUSED);
      await expect(page.getByRole("button", { name: "Entrar" })).toBeEnabled();
    }
    await signIn(page, "SELLER", "wrong");

    await expect(page.getByRole("alert")).toHaveText(
      `${TOO_MANY}Aguarde 15 minutos e tente de novo.`,
    );
    expect(api.of("/api/v1/auth/login")).toHaveLength(5);
    await expectNoViolations(page);
  });

  test("shows the password with the keyboard", async ({ page }) => {
    await simulateApi(page);
    await page.goto("/entrar");
    await page.getByLabel("Senha", { exact: true }).fill("visible");

    await page.getByLabel("Senha", { exact: true }).focus();
    await page.keyboard.press("Tab");
    await expect(
      page.getByRole("button", { name: "Mostrar senha" }),
    ).toBeFocused();
    await page.keyboard.press("Enter");

    await expect(page.getByLabel("Senha", { exact: true })).toHaveAttribute(
      "type",
      "text",
    );
    await expect(
      page.getByRole("button", { name: "Ocultar senha" }),
    ).toBeFocused();
    await expectNoViolations(page);
  });

  test("signs in with the keyboard alone", async ({ page }) => {
    await simulateApi(page);
    await page.goto("/entrar");

    await expect(page.getByLabel("E-mail")).toBeFocused();
    await page.keyboard.type(PEOPLE.FINANCE.email);
    await page.keyboard.press("Tab");
    await page.keyboard.type(PASSWORD);
    await page.keyboard.press("Enter");

    // S3-12: finance opens on its approval queue.
    await expect(heading(page, "Aprovações")).toBeVisible();
    await expect(page).toHaveURL(/\/aprovacoes$/);
  });

  test("has no automatically detectable violations", async ({ page }) => {
    await simulateApi(page);
    await page.goto("/entrar");
    await expect(heading(page, "Entrar")).toBeVisible();
    await expectNoViolations(page);

    await page.getByRole("button", { name: "Entrar" }).click();
    await expect(page.getByLabel("E-mail")).toBeFocused();
    await expectNoViolations(page);
  });
});

test.describe("session", () => {
  test("keeps the tokens where the card says", async ({ page, context }) => {
    await open(page, "SELLER");

    const stored = await page.evaluate(() => ({
      session: { ...window.sessionStorage },
      local: { ...window.localStorage },
      cookie: document.cookie,
    }));
    // The opening's mark (S2-X1) says nothing about the person.
    expect(Object.keys(stored.session).sort()).toEqual([
      "distrilux.opening-seen",
      "distrilux.session",
    ]);
    expect(JSON.stringify(stored)).not.toContain("access-");
    expect(stored.session["distrilux.session"]).toContain("refresh-1");
    expect(stored.local).toEqual({});
    expect(stored.cookie).toBe("");
    expect(await context.cookies()).toEqual([]);
    expect(page.url()).not.toContain("refresh-");
  });

  test("sends the access token on the calls of the pages", async ({ page }) => {
    const api = await open(page, "SELLER");

    // S3-12: the seller's home asks for the customers at risk; the simulated
    // API has no answer for them here, so the call is recorded as unexpected.
    const risk = () => api.of("/api/v1/risk/customers");
    await expect.poll(() => risk().length).toBeGreaterThan(0);
    await expect
      .poll(() => api.of("/api/v1/erp-sync/status").length)
      .toBeGreaterThan(0);
    expect(risk().at(-1)?.authorization).toBe("Bearer access-1");
    expect(api.of("/api/v1/erp-sync/status").at(-1)?.authorization).toBe(
      "Bearer access-1",
    );
  });

  test("never renews by a timer", async ({ page }) => {
    await page.clock.install();
    const api = await open(page, "SELLER");
    await expect
      .poll(() => api.of("/api/v1/erp-sync/status").length)
      .toBeGreaterThan(0);

    await page.clock.runFor("20:00");

    expect(api.of("/api/v1/auth/refresh")).toEqual([]);
  });

  test("ends on a refused renewal and returns to the page after signing in", async ({
    page,
  }) => {
    const api = await simulateApi(page);
    // Every page call now needs a renewal first.
    api.accessTokenLifetime = 10 * 1000;
    api.refresh = 401;
    // /contratos stands for any page reserved to one role.
    await page.goto("/contratos");
    await signIn(page, "SALES_MANAGER");

    await expect(page.getByText(EXPIRED)).toBeVisible();
    await expect(page).toHaveURL(/\/entrar$/);
    expect(
      await page.evaluate(() => Object.keys(window.sessionStorage)),
    ).toEqual(["distrilux.opening-seen"]);
    await expectNoViolations(page);

    api.accessTokenLifetime = 15 * 60 * 1000;
    await signIn(page, "SALES_MANAGER");
    await expect(heading(page, "Contratos")).toBeVisible();
    await expect(page).toHaveURL(/\/contratos$/);
  });

  test("stays on the same page after a reload", async ({ page }) => {
    const api = await open(page, "SALES_MANAGER", "/contratos");

    await page.reload();

    await expect(heading(page, "Contratos")).toBeVisible();
    await expect(page).toHaveURL(/\/contratos$/);
    expect(api.of("/api/v1/auth/refresh")).toHaveLength(1);
  });

  test("offers to try again when the service is unavailable on a reload", async ({
    page,
  }) => {
    const api = await open(page, "SELLER");
    api.refresh = 500;

    await page.reload();
    await expect(
      page.getByRole("button", { name: "Tentar de novo" }),
    ).toBeVisible();
    api.refresh = "session";
    await page.getByRole("button", { name: "Tentar de novo" }).click();

    await expect(heading(page, "Início")).toBeVisible();
  });

  test("asks a new tab to sign in", async ({ page, context }) => {
    await open(page, "SELLER");

    const other = await context.newPage();
    await simulateApi(other);
    await other.goto("/");

    await expect(heading(other, "Entrar")).toBeVisible();
    await expect(other).toHaveURL(/\/entrar$/);
  });
});

test.describe("access by role", () => {
  for (const path of ["/painel", "/contratos"]) {
    test(`denies the seller ${path} at the same address`, async ({ page }) => {
      await open(page, "SELLER", path);

      await expect(heading(page, NO_ACCESS)).toBeVisible();
      await expect(page).toHaveURL(new RegExp(`${path}$`));
      await expectNoViolations(page);

      await page
        .getByRole("link", { name: "Voltar para a tela inicial" })
        .click();
      await expect(heading(page, "Início")).toBeVisible();
    });
  }

  test("denies finance the new order, which is not in its menu", async ({
    page,
  }) => {
    await open(page, "FINANCE", "/pedidos/novo");

    await expect(heading(page, NO_ACCESS)).toBeVisible();
    await expect(page.getByText("Novo pedido")).toHaveCount(0);
  });

  // Today the customer screens (S2-05), the new order (S2-06), the finance
  // queue (S2-08), "Meus pedidos" (S2-09), the triage (S3-02a), the contracts
  // (S3-03), the manager's dashboard (S3-04), and the customers at risk (S3-07)
  // are ready: Clientes for the three roles that use them, "Novo pedido",
  // "Meus pedidos", "Clientes em risco", and "Triagem" for sellers and sales
  // managers, "Painel", "Clientes em atraso", and "Contratos" for sales
  // managers only, "Aprovações" for finance, "Pedidos" (every seller, S3-15)
  // for sales managers and finance, "Carga do histórico" and "Sincronização com o ERP"
  // for ADMIN.
  const MENU_OF_TODAY: Record<Role, string[]> = {
    SELLER: [
      "Novo pedido",
      "Clientes",
      "Meus pedidos",
      "Clientes em risco",
      "Triagem",
      "Trocar senha",
    ],
    SALES_MANAGER: [
      "Novo pedido",
      "Clientes",
      "Pedidos",
      "Painel",
      "Clientes em atraso",
      "Clientes em risco",
      "Contratos",
      "Triagem",
      "Trocar senha",
    ],
    // S3-15 and S3-17: finance reads every order, the dashboard and the overdue customers.
    FINANCE: [
      "Clientes",
      "Pedidos",
      "Aprovações",
      "Painel",
      "Clientes em atraso",
      "Trocar senha",
    ],
    // S3-09 and S3-10: Início, Usuários, the two S3-09 screens, Auditoria.
    ADMIN: [
      "Início",
      "Usuários",
      "Carga do histórico",
      "Sincronização com o ERP",
      "Auditoria",
      "Trocar senha",
    ],
  };
  for (const role of Object.keys(PEOPLE) as Role[]) {
    const items = MENU_OF_TODAY[role];
    test(`shows ${role} its name and profile, and the menu of today`, async ({
      page,
    }) => {
      await open(page, role);

      const sidebar = page.getByRole("complementary");
      await expect(sidebar.getByText(PEOPLE[role].name)).toBeVisible();
      // The menu links; the logo is a link too.
      await expect(
        sidebar.getByRole("link").filter({ hasNot: page.getByRole("img") }),
      ).toHaveText(items);
      await expect(sidebar.getByText(/^Atualizado em /)).toBeVisible();
    });
  }
});

test.describe("layout width", () => {
  test("has the sidebar from 760px", async ({ page }) => {
    await page.setViewportSize({ width: 760, height: 800 });
    await open(page, "SELLER");

    await expect(page.getByRole("complementary")).toBeVisible();
    await expect(page.getByRole("banner")).toBeHidden();
  });

  test("has the top strip below 760px, the badge in one line under it, and no sideways scroll", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 759, height: 800 });
    await simulateApi(page);
    await page.goto("/");
    await signIn(page, "SELLER");

    const strip = page.getByRole("banner");
    await expect(strip).toBeVisible();
    await expect(page.getByRole("complementary")).toBeHidden();
    await expect(strip.getByText(/^Atualizado em /)).toHaveCount(0);
    await page.setViewportSize({ width: 390, height: 844 });
    const badge = page.getByText(/^Atualizado em /).locator("visible=true");
    await expect(badge).toHaveCount(1);
    const stripBox = await strip.boundingBox();
    const badgeBox = await badge.boundingBox();
    expect(badgeBox?.y).toBeGreaterThanOrEqual(
      (stripBox?.y ?? 0) + (stripBox?.height ?? 0),
    );
    // One line of small text.
    expect(badgeBox?.height).toBeLessThan(24);
    const account = strip.getByRole("button", {
      name: "Conta de Patrícia Lins",
    });
    await expect(account).toHaveText("P");
    expect((await account.boundingBox())?.height).toBeGreaterThanOrEqual(44);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
    await expectNoViolations(page);
  });

  test("opens the account with the keyboard and signs out from it", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const api = await simulateApi(page);
    await page.goto("/");
    await signIn(page, "FINANCE");
    const account = page.getByRole("button", { name: /^Conta de / });

    await account.focus();
    await page.keyboard.press("Enter");
    const panel = page.getByRole("dialog");
    await expect(panel.getByText("Sérgio Alves")).toBeVisible();
    await expect(panel.getByText("Financeiro")).toBeVisible();
    await expectNoViolations(page);
    await page.keyboard.press("Escape");
    await expect(panel).toBeHidden();
    await expect(account).toBeFocused();

    await account.click();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Sair" })
      .click();

    await expect(heading(page, "Entrar")).toBeVisible();
    expect(api.of("/api/v1/auth/logout")).toHaveLength(1);
  });
});

test.describe("sign out", () => {
  test("revokes the session, erases it, and the back button does not reopen the page", async ({
    page,
  }) => {
    const api = await open(page, "FINANCE");
    // A page of the portal before the one where the person signs out. Finance
    // already lands on /aprovacoes (S3-12), so it goes to another page.
    await page
      .getByRole("link", { name: "Clientes", exact: true })
      .first()
      .click();
    await expect(page).toHaveURL(/\/clientes$/);

    await page.getByRole("button", { name: "Sair" }).click();

    await expect(heading(page, "Entrar")).toBeVisible();
    await expect(page.getByText(EXPIRED)).toHaveCount(0);
    expect(api.of("/api/v1/auth/logout").map((call) => call.body)).toEqual([
      { refreshToken: "refresh-1" },
    ]);
    expect(
      await page.evaluate(() => Object.keys(window.sessionStorage)),
    ).toEqual(["distrilux.opening-seen"]);

    await page.goBack();
    await expect(heading(page, "Entrar")).toBeVisible();
    await expect(page).toHaveURL(/\/entrar$/);
    await expect(page.getByRole("button", { name: "Sair" })).toHaveCount(0);
  });
});

test.describe("opening", () => {
  const splash = (page: Page) => page.getByTestId("opening-splash");

  test("runs once per tab and ends on the email field", async ({ page }) => {
    await simulateApi(page, { opening: true });
    await page.goto("/entrar");

    await expect(splash(page)).toBeVisible();
    await expectNoViolations(page);
    await expect(splash(page)).toBeHidden({ timeout: 3000 });
    await expect(page.getByLabel("E-mail")).toBeFocused();

    await page.reload();
    await expect(page.getByLabel("E-mail")).toBeFocused();
    await expect(splash(page)).toHaveCount(0);
  });

  test("ends at once with a key", async ({ page }) => {
    await simulateApi(page, { opening: true });
    await page.goto("/entrar");

    await expect(splash(page)).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(splash(page)).toHaveCount(0);
    await expect(page.getByLabel("E-mail")).toBeFocused();
  });

  test("does not run with reduced motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await simulateApi(page, { opening: true });
    await page.goto("/entrar");

    await expect(page.getByLabel("E-mail")).toBeFocused();
    await expect(splash(page)).toHaveCount(0);
  });
});
