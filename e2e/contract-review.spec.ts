import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

import {
  PALMARES_DOCUMENT,
  palmaresProposal,
  SURUBIM_DOCUMENT,
} from "../src/features/contracts/__tests__/proposal-fixtures";

import {
  ENGLISH_DETAIL,
  simulateContractProposals,
} from "./support/simulated-contract-proposals";
import type { SimulatedContractProposals } from "./support/simulated-contract-proposals";
import { PASSWORD, PEOPLE, simulateApi } from "./support/simulated-api";
import { simulateContracts } from "./support/simulated-contracts";

// S3-06: the review queue on /contratos and the review page, against the
// simulated API (spec: contracts).
type Role = keyof typeof PEOPLE;

const NO_ACCESS = "Você não tem acesso a esta página";
const REVIEW = `/contratos/conferir/${PALMARES_DOCUMENT}`;

async function signIn(page: Page, role: Role) {
  await page.getByLabel("E-mail").fill(PEOPLE[role].email);
  await page.getByLabel("Senha", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page).not.toHaveURL(/\/entrar/);
}

async function openAs(
  page: Page,
  role: Role,
  {
    path = "/contratos",
    prepare = () => undefined,
  }: {
    path?: string;
    prepare?: (proposals: SimulatedContractProposals) => void;
  } = {},
) {
  let signedIn: Role | null = null;
  await simulateApi(page);
  await simulateContracts(page, () => signedIn);
  const proposals = await simulateContractProposals(page, () => signedIn);
  prepare(proposals);
  await page.goto(path);
  signedIn = role;
  await signIn(page, role);
  return proposals;
}

async function expectNoViolations(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(violations).toEqual([]);
}

// /triagem for the Palmares contract: the customer found is outside the
// uploader's portfolio, and the save is refused until it is chosen.
async function simulateContractTriage(
  page: Page,
  proposals: SimulatedContractProposals,
) {
  const outside = { code: "C0187", name: "Atacado Sertão" };
  const triage = {
    documentId: PALMARES_DOCUMENT,
    runId: "00000000-0000-4000-9000-000000000001",
    documentType: "CONTRACT",
    reason: "Contrato de fornecimento.",
    customer: { ...outside, outsidePortfolio: true },
    candidates: [],
    observations: [],
    steps: [],
    costUsd: 0.001,
  };
  const chosen: unknown[] = [];
  const documents = `/api/v1/documents/${PALMARES_DOCUMENT}`;
  await page.route(/:3001\/api\/v1\/documents\/quota$/, (route) =>
    route.fulfill({ json: { limit: 30, usedToday: 0 } }),
  );
  await page.route(`**${documents}`, (route) =>
    route.fulfill({
      json: {
        id: PALMARES_DOCUMENT,
        status: "READ",
        originalName: "contrato-palmares.pdf",
        sizeBytes: 5,
        pageCount: 1,
        readable: true,
        uploadedAt: "2026-12-07T13:00:00.000Z",
        readAt: "2026-12-07T13:00:11.000Z",
      },
    }),
  );
  await page.route(`**${documents}/triage`, (route) =>
    route.fulfill({ json: triage }),
  );
  await page.route(`**${documents}/customer`, (route) => {
    if (route.request().method() === "OPTIONS") {
      return route.fulfill({ status: 204 });
    }
    chosen.push(route.request().postDataJSON());
    proposals.proposals.set(PALMARES_DOCUMENT, {
      ...palmaresProposal,
      customer: outside,
    } as unknown as typeof palmaresProposal);
    proposals.saveAnswer = "saved";
    return route.fulfill({ json: triage });
  });
  return chosen;
}

const queue = (page: Page) =>
  page.getByRole("region", { name: "Para conferir" });

test.describe("Para conferir", () => {
  test("lists the oldest upload first, with the warnings, above the contracts", async ({
    page,
  }) => {
    await openAs(page, "SALES_MANAGER");

    const items = queue(page)
      .getByRole("listitem")
      .filter({
        has: page.getByRole("link", { name: /Conferir/ }),
      });
    await expect(items).toHaveCount(2);
    await expect(items.nth(0)).toContainText("contrato-surubim.pdf");
    await expect(items.nth(0)).toContainText("Aditivo aguardando o contrato");
    await expect(items.nth(1)).toContainText("contrato-palmares.pdf");
    await expect(page.getByRole("table", { name: "Contratos" })).toBeVisible();
    await expectNoViolations(page);
  });

  test("opens a review by keyboard", async ({ page }) => {
    await openAs(page, "SALES_MANAGER");
    const link = queue(page)
      .getByRole("listitem")
      .filter({ hasText: "contrato-palmares.pdf" })
      .getByRole("link", { name: /Conferir/ });
    await expect(link).toBeVisible();

    for (let presses = 0; presses < 40; presses += 1) {
      if (await link.evaluate((element) => element === document.activeElement))
        break;
      await page.keyboard.press("Tab");
    }
    await expect(link).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(new RegExp(`${REVIEW}$`));
    await expect(
      page.getByRole("heading", { level: 1, name: "Conferir contrato" }),
    ).toBeVisible();
  });
});

test.describe("review", () => {
  test("shows the PDF beside the fields, the excerpts and the API's dates", async ({
    page,
  }) => {
    await openAs(page, "SALES_MANAGER", { path: REVIEW });

    await expect(
      page.getByTitle("Prévia de contrato-palmares.pdf"),
    ).toBeVisible();
    const contract = page.getByRole("region", { name: "Contrato CF-2026-005" });
    await expect(contract.getByLabel("Início")).toHaveValue("2026-03-01");
    await expect(
      contract.getByText("Trecho: vigência a partir de 1º de março de 2026"),
    ).toBeVisible();
    await expect(contract.getByText("30/12/2026")).toBeVisible();
    await expectNoViolations(page);
  });

  test("saves by keyboard, with no customer in the body, and returns to the list", async ({
    page,
  }) => {
    const proposals = await openAs(page, "SALES_MANAGER", { path: REVIEW });

    const notice = page
      .getByRole("region", { name: "Contrato CF-2026-005" })
      .getByLabel("Aviso prévio (dias)");
    await notice.focus();
    await notice.fill("90");
    const save = page.getByRole("button", { name: "Salvar" });
    await save.focus();
    await page.keyboard.press("Enter");

    await expect(page).toHaveURL(/\/contratos$/);
    await expect(page.getByText("Contrato salvo.")).toBeVisible();
    const [call] = proposals.of("POST", "/save");
    expect(call?.body).toEqual({
      items: [
        {
          kind: "CONTRACT",
          number: "CF-2026-005",
          startDate: "2026-03-01",
          endDate: "2027-02-28",
          noticeDays: 90,
          autoRenewal: true,
          minMonthlyVolumeCents: 1_500_000,
        },
      ],
    });
    await expect(queue(page)).not.toContainText("contrato-palmares.pdf");
  });

  test("shows a refused save in Portuguese and keeps the form", async ({
    page,
  }) => {
    await openAs(page, "SALES_MANAGER", {
      path: `/contratos/conferir/${SURUBIM_DOCUMENT}`,
      prepare: (proposals) => {
        proposals.saveAnswer = {
          status: 409,
          code: "base_contract_not_saved",
          extra: { number: "CF-2025-016" },
        };
      },
    });

    await page.getByRole("button", { name: "Salvar" }).click();
    const said = "O contrato CF-2025-016 deste aditivo ainda não foi salvo.";
    // Said at the bottom of the screen and in the page alert, which takes
    // focus and comes into view.
    await expect(
      page.getByRole("region", { name: "Mensagens" }).getByText(said),
    ).toBeVisible();
    const alert = page.getByRole("main").getByRole("alert");
    await expect(alert.getByText(said)).toBeInViewport();
    expect(
      await alert.evaluate((element) =>
        element.parentElement?.contains(document.activeElement),
      ),
    ).toBe(true);
    await expect(page.getByText(ENGLISH_DETAIL)).toHaveCount(0);
    await expect(
      page
        .getByRole("region", { name: "Aditivo nº 1 do contrato CF-2025-016" })
        .getByLabel("Fim"),
    ).toHaveValue("2027-05-15");
    await expectNoViolations(page);
  });

  test("changes the customer outside the portfolio on /triagem and then saves (B4)", async ({
    page,
  }) => {
    const proposals = await openAs(page, "SALES_MANAGER", {
      path: REVIEW,
      prepare: (simulated) => {
        simulated.proposals.set(PALMARES_DOCUMENT, {
          ...palmaresProposal,
          customer: null,
        } as unknown as typeof palmaresProposal);
        simulated.saveAnswer = {
          status: 409,
          code: "proposal_customer_missing",
        };
      },
    });
    const chosen = await simulateContractTriage(page, proposals);

    await page.getByRole("button", { name: "Salvar" }).click();
    await page
      .getByRole("main")
      .getByRole("alert")
      .getByRole("link", { name: "Trocar cliente" })
      .click();
    await expect(page).toHaveURL(
      new RegExp(`/triagem\\?documento=${PALMARES_DOCUMENT}$`),
    );
    const result = page.getByRole("region", { name: "Resultado" });
    await expect(result.getByText("Atacado Sertão · C0187")).toBeVisible();
    await expectNoViolations(page);
    await result.getByRole("button", { name: "É este" }).click();
    await result.getByRole("link", { name: "Conferir contrato" }).click();

    await expect(page.getByRole("region", { name: "Cliente" })).toContainText(
      "Atacado Sertão",
    );
    await page.getByRole("button", { name: "Salvar" }).click();
    await expect(page.getByText("Contrato salvo.")).toBeVisible();
    expect(chosen).toEqual([{ customerCode: "C0187" }]);
  });

  test("discards after confirming, by keyboard", async ({ page }) => {
    const proposals = await openAs(page, "SALES_MANAGER", { path: REVIEW });

    await page.getByRole("button", { name: "Descartar" }).focus();
    await page.keyboard.press("Enter");
    const confirm = page.getByRole("alertdialog");
    await expect(confirm).toContainText(
      "Descartar este contrato? O PDF continua na triagem.",
    );
    await expectNoViolations(page);
    await confirm.getByRole("button", { name: "Descartar" }).focus();
    await page.keyboard.press("Enter");

    await expect(page).toHaveURL(/\/contratos$/);
    await expect(page.getByText("Contrato descartado.")).toBeVisible();
    expect(proposals.of("POST", "/discard")).toHaveLength(1);
  });
});

test.describe("access", () => {
  for (const role of ["SELLER", "FINANCE", "ADMIN"] as const) {
    test(`${role} gets no access to the review and makes no proposal call`, async ({
      page,
    }) => {
      const proposals = await openAs(page, role, { path: REVIEW });

      await expect(
        page.getByRole("heading", { name: NO_ACCESS }),
      ).toBeVisible();
      await expect(page).toHaveURL(new RegExp(`${REVIEW}$`));
      expect(proposals.calls).toEqual([]);
      await expectNoViolations(page);
    });
  }

  test("the seller cannot reach the queue on /contratos", async ({ page }) => {
    const proposals = await openAs(page, "SELLER");

    await expect(page.getByRole("heading", { name: NO_ACCESS })).toBeVisible();
    await expect(queue(page)).toHaveCount(0);
    expect(proposals.calls).toEqual([]);
  });
});

// Phone widths: the layout viewport must stay the device width, and nothing
// scrolls sideways, on the queue and on the review.
for (const isMobile of [false, true]) {
  for (const width of [360, 375, 390, 430]) {
    test.describe(`phone at ${width}px${isMobile ? " with phone emulation" : ""}`, () => {
      test.use({
        viewport: { width, height: 800 },
        isMobile,
        hasTouch: isMobile,
      });

      test("the PDF fits the width, leaves page below it and opens full screen", async ({
        page,
      }) => {
        // A 700 px tall phone: the PDF takes 60 to 75% of the screen, so a
        // finger beside or below it still scrolls the page.
        const PHONE_HEIGHT = 700;
        await page.setViewportSize({ width, height: PHONE_HEIGHT });
        await openAs(page, "SALES_MANAGER", { path: REVIEW });
        const frame = page.getByTitle("Prévia de contrato-palmares.pdf");
        await expect(frame).toHaveAttribute("src", /^blob:.*#view=FitH$/);
        const box = await frame.boundingBox();
        expect(box?.width).toBeLessThanOrEqual(width);
        expect(box?.height).toBeGreaterThanOrEqual(PHONE_HEIGHT * 0.6);
        expect(box?.height).toBeLessThanOrEqual(PHONE_HEIGHT * 0.75);
        // With the frame's top at the top of the screen, page is left below.
        await frame.evaluate((element) =>
          element.scrollIntoView({ block: "start" }),
        );
        const top = await frame.boundingBox();
        expect(
          PHONE_HEIGHT - ((top?.y ?? 0) + (top?.height ?? 0)),
        ).toBeGreaterThanOrEqual(PHONE_HEIGHT * 0.25);

        // Headless Chromium downloads a PDF opened in a tab instead of
        // showing it: record the address the button opens.
        await page.evaluate(() => {
          const seen: unknown[][] = [];
          Object.assign(window, { openedWith: seen });
          window.open = (...args: unknown[]) => {
            seen.push(args);
            return null;
          };
        });
        await page
          .getByRole("button", { name: "Abrir PDF em tela cheia" })
          .click();
        const source = (await frame.getAttribute("src")) ?? "";
        expect(
          await page.evaluate(
            () => (window as unknown as { openedWith: unknown[][] }).openedWith,
          ),
        ).toEqual([[source.replace("#view=FitH", ""), "_blank", "noopener"]]);
      });

      for (const path of [
        "/contratos",
        REVIEW,
        `/contratos/conferir/${SURUBIM_DOCUMENT}`,
      ]) {
        test(`no sideways scroll on ${path}`, async ({ page }) => {
          await openAs(page, "SALES_MANAGER", { path });
          await expect(
            path === "/contratos"
              ? queue(page).getByText("contrato-palmares.pdf")
              : page.getByRole("button", { name: "Salvar" }),
          ).toBeVisible();

          const found = await page.evaluate((device) => {
            const problems: string[] = [];
            const root = document.documentElement;
            const screens = {
              innerWidth: window.innerWidth,
              visualViewport: window.visualViewport?.width,
              clientWidth: root.clientWidth,
            };
            for (const [name, value] of Object.entries(screens)) {
              if (value !== device)
                problems.push(`${name}: ${value} ≠ ${device}`);
            }
            if (root.scrollWidth > root.clientWidth) {
              problems.push(`page: ${root.scrollWidth} > ${root.clientWidth}`);
            }
            for (const element of document.querySelectorAll("main *")) {
              if (element.clientWidth <= 1) continue;
              if (
                element.scrollWidth > element.clientWidth + 1 &&
                getComputedStyle(element).overflowX !== "visible"
              ) {
                problems.push(
                  `${element.tagName.toLowerCase()} scrolls sideways`,
                );
              }
            }
            return problems;
          }, width);
          expect(found).toEqual([]);
          await expectNoViolations(page);
        });
      }
    });
  }
}
