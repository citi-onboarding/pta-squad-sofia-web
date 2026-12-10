import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

import { PASSWORD, PEOPLE, simulateApi } from "./support/simulated-api";
import type { SimulatedApi } from "./support/simulated-api";
import { simulateAccess } from "./support/simulated-access";

// S3-10: user administration, the audit, and the mandatory password change
// against the simulated API (spec: access).
type Role = keyof typeof PEOPLE;

const NO_ACCESS = "Você não tem acesso a esta página";
const FREE_PATHS = [
  "/api/v1/auth/login",
  "/api/v1/auth/me",
  "/api/v1/auth/password",
  "/api/v1/auth/refresh",
  "/api/v1/auth/logout",
];

async function signIn(page: Page, role: Role) {
  await page.getByLabel("E-mail").fill(PEOPLE[role].email);
  await page.getByLabel("Senha", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page).not.toHaveURL(/\/entrar/);
}

async function openAs(
  page: Page,
  role: Role,
  { path = "/usuarios", mustChangePassword = false } = {},
) {
  let signedIn: Role | null = null;
  const api = await simulateApi(page);
  api.mustChangePassword = mustChangePassword;
  const access = await simulateAccess(page, () => signedIn);
  await page.goto(path);
  signedIn = role;
  await signIn(page, role);
  return { api, access };
}

async function expectNoViolations(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(violations).toEqual([]);
}

function callsOutsideFreeRoutes(api: SimulatedApi) {
  return api.calls
    .map((call) => call.path)
    .filter((path) => !FREE_PATHS.includes(path));
}

test.describe("Usuários", () => {
  test("lists the accounts and offers the administrator menu and Trocar senha", async ({
    page,
  }) => {
    await openAs(page, "ADMIN");

    await expect(
      page.getByRole("heading", { level: 1, name: "Usuários" }),
    ).toBeVisible();
    await expect(
      page.getByRole("row", { name: /Patrícia Lins/ }),
    ).toContainText("Vendedor");
    const side = page.getByRole("complementary");
    await expect(
      side.getByRole("navigation", { name: "Menu" }).getByRole("link"),
    ).toHaveText([
      "Início",
      "Usuários",
      "Carga do histórico",
      "Sincronização com o ERP",
      "Auditoria",
    ]);
    await expect(
      side.getByRole("link", { name: "Trocar senha" }),
    ).toBeVisible();
    await expectNoViolations(page);
  });

  test("creates a seller picking the ERP seller from the list", async ({
    page,
  }) => {
    const { access } = await openAs(page, "ADMIN");

    await page.getByRole("button", { name: "Novo usuário" }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByLabel("Nome").fill("Rui Barbosa");
    await dialog.getByLabel("E-mail").fill("rui@example.com");
    await dialog.getByLabel("Perfil").selectOption("SELLER");
    await expect(
      dialog.getByRole("option", {
        name: "Patrícia Lins — 12 clientes — em uso por Patrícia Lins",
      }),
    ).toBeDisabled();
    await dialog.getByLabel("Vendedor do ERP").selectOption("Rui Barbosa");
    await dialog
      .getByLabel("Senha temporária", { exact: true })
      .fill("Temporaria-2026");
    await dialog
      .getByLabel("Repita a senha temporária")
      .fill("Temporaria-2026");
    await expectNoViolations(page);
    await dialog.getByRole("button", { name: "Criar usuário" }).click();

    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(page.getByRole("row", { name: /Rui Barbosa/ })).toContainText(
      "Senha temporária",
    );
    expect(access.users.map((user) => user.email)).toContain("rui@example.com");
  });

  test("deactivates and reactivates an account", async ({ page }) => {
    await openAs(page, "ADMIN");
    const row = page.getByRole("row", { name: /Patrícia Lins/ });

    await row.getByRole("button", { name: "Desativar Patrícia Lins" }).click();
    await page
      .getByRole("dialog", { name: "Desativar Patrícia Lins?" })
      .getByRole("button", { name: "Desativar" })
      .click();
    await expect(row).toContainText("Inativo");
    await row.getByRole("button", { name: "Reativar Patrícia Lins" }).click();
    await expect(row).toContainText("Ativo");
  });

  test("does not offer the administrator's own row a status change", async ({
    page,
  }) => {
    await openAs(page, "ADMIN");
    const row = page.getByRole("row", { name: /Lucas Prado/ });

    await expect(
      row.getByRole("button", { name: "Editar Lucas Prado" }),
    ).toBeVisible();
    await expect(row.getByRole("button", { name: /Desativar/ })).toHaveCount(0);
  });

  test("sets a new temporary password", async ({ page }) => {
    const { access } = await openAs(page, "ADMIN");

    await page
      .getByRole("button", { name: "Nova senha temporária de Patrícia Lins" })
      .click();
    const dialog = page.getByRole("dialog");
    await dialog
      .getByLabel("Senha temporária", { exact: true })
      .fill("Nova-Temp-2026");
    await dialog.getByLabel("Repita a senha temporária").fill("Nova-Temp-2026");
    await dialog.getByRole("button", { name: "Definir senha" }).click();

    await expect(page.getByRole("dialog")).toHaveCount(0);
    expect(
      access.users.find((user) => user.name === "Patrícia Lins")
        ?.mustChangePassword,
    ).toBe(true);
  });

  for (const role of ["SELLER", "SALES_MANAGER", "FINANCE"] as const) {
    test(`says ${role} has no access to Usuários and Auditoria`, async ({
      page,
    }) => {
      await openAs(page, role, { path: "/usuarios" });
      await expect(page.getByText(NO_ACCESS)).toBeVisible();

      await page.goto("/auditoria");
      await expect(page.getByText(NO_ACCESS)).toBeVisible();
      await expect(page.getByRole("link", { name: "Usuários" })).toHaveCount(0);
      await expect(page.getByRole("link", { name: "Auditoria" })).toHaveCount(
        0,
      );
    });
  }
});

test.describe("Auditoria", () => {
  test("lists the events newest first with before and after", async ({
    page,
  }) => {
    await openAs(page, "ADMIN", { path: "/auditoria" });

    await expect(
      page.getByRole("heading", { level: 1, name: "Auditoria" }),
    ).toBeVisible();
    const rows = page.getByRole("row");
    await expect(rows.nth(1)).toContainText(
      "Perfil: Gerente comercial → Vendedor",
    );
    await expect(rows.nth(2)).toContainText("Campos: e-mail");
    await expectNoViolations(page);
  });
});

test.describe("Trocar senha", () => {
  test("keeps a person with a temporary password on Trocar senha until the change", async ({
    page,
  }) => {
    const { api } = await openAs(page, "SELLER", {
      path: "/pedidos",
      mustChangePassword: true,
    });

    await expect(page).toHaveURL(/\/trocar-senha$/);
    await page.goto("/clientes");
    await expect(page).toHaveURL(/\/trocar-senha$/);
    await expect(page.getByRole("complementary").getByRole("link")).toHaveCount(
      0,
    );
    expect(callsOutsideFreeRoutes(api)).toEqual([]);
    await expectNoViolations(page);

    await page.getByLabel("Senha atual").fill(PASSWORD);
    await page
      .getByLabel("Nova senha", { exact: true })
      .fill("Nova-Senha-2026");
    await page.getByLabel("Repita a nova senha").fill("Nova-Senha-2026");
    await page.getByRole("button", { name: "Trocar senha" }).click();

    await expect(page).toHaveURL(/\/$/);
    await expect(
      page
        .getByRole("complementary")
        .getByRole("link", { name: "Clientes", exact: true }),
    ).toBeVisible();
  });

  test("shows the message of the API and stays when the change is refused", async ({
    page,
  }) => {
    await openAs(page, "FINANCE", {
      path: "/trocar-senha",
      mustChangePassword: true,
    });

    await page.getByLabel("Senha atual").fill("Errada#Senha1");
    await page
      .getByLabel("Nova senha", { exact: true })
      .fill("Nova-Senha-2026");
    await page.getByLabel("Repita a nova senha").fill("Nova-Senha-2026");
    await page.getByRole("button", { name: "Trocar senha" }).click();

    await expect(page.getByText("Fictitious problem.")).toBeVisible();
    await expect(page).toHaveURL(/\/trocar-senha$/);
  });

  for (const role of ["SELLER", "SALES_MANAGER", "FINANCE", "ADMIN"] as const) {
    test(`lets ${role} change the password from the menu`, async ({ page }) => {
      await openAs(page, role, { path: "/" });

      await page
        .getByRole("complementary")
        .getByRole("link", { name: "Trocar senha" })
        .click();
      await page.getByLabel("Senha atual").fill(PASSWORD);
      await page
        .getByLabel("Nova senha", { exact: true })
        .fill("Nova-Senha-2026");
      await page.getByLabel("Repita a nova senha").fill("Nova-Senha-2026");
      await page.getByRole("button", { name: "Trocar senha" }).click();

      await expect(page.getByText("Senha alterada.")).toBeVisible();
    });
  }
});
