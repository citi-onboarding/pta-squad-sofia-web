import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

import { simulateAdmin } from "./support/simulated-admin";
import { PASSWORD, PEOPLE, simulateApi } from "./support/simulated-api";

// S3-09: the administrator screens against the simulated API (specs:
// historical-load and erp-sync).
type Role = keyof typeof PEOPLE;
type Admin = Awaited<ReturnType<typeof simulateAdmin>>;

const NO_ACCESS = "Você não tem acesso a esta página";
const PHONE = { width: 390, height: 844 };
const PAGES = [
  ["/", "Início"],
  ["/carga-do-historico", "Carga do histórico"],
  ["/sincronizacao", "Sincronização com o ERP"],
] as const;

async function openAs(
  page: Page,
  role: Role,
  path: string,
  prepare: (admin: Admin) => void = () => undefined,
) {
  await simulateApi(page);
  const admin = await simulateAdmin(page);
  prepare(admin);
  await page.goto(path);
  await page.getByLabel("E-mail").fill(PEOPLE[role].email);
  await page.getByLabel("Senha", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page).not.toHaveURL(/\/entrar/);
  return admin;
}

async function expectNoViolations(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(violations).toEqual([]);
}

const heading = (page: Page, name: string) =>
  page.getByRole("heading", { level: 1, name });

const overflows = (page: Page) =>
  page.evaluate(
    () =>
      document.documentElement.scrollWidth >
      document.documentElement.clientWidth,
  );

for (const [size, viewport] of [
  ["desktop", { width: 1440, height: 900 }],
  ["phone", PHONE],
] as const) {
  for (const [path, title] of PAGES) {
    test(`${title} on a ${size} is accessible and fits`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await openAs(page, "ADMIN", path);

      await expect(heading(page, title)).toBeVisible();
      await expect(page.getByText("Carregando")).toHaveCount(0);
      expect(await overflows(page)).toBe(false);
      await expectNoViolations(page);
    });
  }
}

test("goes from the home to a pending row and its original row", async ({
  page,
}) => {
  await openAs(page, "ADMIN", "/");

  await page.getByRole("link", { name: "Ver pendências da carga" }).click();
  await expect(page).toHaveURL(/\/carga-do-historico$/);
  const file = page.getByRole("region", {
    name: "Clientes - Comercial.xlsx",
  });
  await expect(file.getByText("Confere")).toBeVisible();
  await file
    .getByRole("button", { name: /^Ver linha original/ })
    .first()
    .click();
  await expect(file.getByText("Loja Inventada")).toBeVisible();
  await expectNoViolations(page);

  await page.getByLabel("Arquivo").selectOption("titulos.csv");
  await expect(file).toHaveCount(0);
});

test("shows the failed runs only", async ({ page }) => {
  await openAs(page, "ADMIN", "/sincronizacao");

  const jobs = page.getByRole("table", { name: "Jobs" });
  await expect(jobs.getByRole("row")).toHaveCount(3);
  await page.getByRole("button", { name: "Só falhas" }).click();
  await expect(jobs.getByRole("row")).toHaveCount(2);
  await expect(
    jobs.getByText(/^Falhou · ERP fora do ar \(503\)/),
  ).toBeVisible();
  await expectNoViolations(page);
});

test("shows the command when the load never ran", async ({ page }) => {
  await openAs(page, "ADMIN", "/carga-do-historico", (admin) => {
    admin.load = null;
  });

  await expect(page.getByText("A carga ainda não rodou")).toBeVisible();
  await expect(page.getByText("pnpm history:load")).toBeVisible();
  await expectNoViolations(page);
});

test("says that the last load failed", async ({ page }) => {
  await openAs(page, "ADMIN", "/carga-do-historico", (admin) => {
    if (admin.load) admin.load.run.status = "FAILED";
  });

  await expect(page.getByText("A última carga falhou")).toBeVisible();
  await expectNoViolations(page);
});

test("has Início, Usuários, Carga, ERP, and Auditoria as tabs on a phone", async ({
  page,
}) => {
  await page.setViewportSize(PHONE);
  await openAs(page, "ADMIN", "/");

  const tabs = page.getByRole("navigation", { name: "Abas" });
  await expect(tabs.getByRole("link")).toHaveText([
    "Início",
    "Usuários",
    "Carga",
    "ERP",
    "Auditoria",
  ]);
  await tabs.getByRole("link", { name: "ERP" }).click();
  await expect(heading(page, "Sincronização com o ERP")).toBeVisible();
  await page
    .getByRole("banner")
    .getByRole("link", { name: "DistriLux: ir para o Início" })
    .click();
  await expect(heading(page, "Início")).toBeVisible();
});

for (const role of ["SELLER", "SALES_MANAGER", "FINANCE"] as const) {
  for (const path of ["/carga-do-historico", "/sincronizacao"]) {
    test(`${role} gets no access to ${path}`, async ({ page }) => {
      const admin = await openAs(page, role, path);

      await expect(heading(page, NO_ACCESS)).toBeVisible();
      expect(admin.calls).toEqual([]);
    });
  }
}
