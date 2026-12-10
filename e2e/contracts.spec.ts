import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

import { PASSWORD, PEOPLE, simulateApi } from "./support/simulated-api";
import { simulateContractProposals } from "./support/simulated-contract-proposals";
import {
  PALMARES_RENEWED,
  simulateContracts,
} from "./support/simulated-contracts";
import type { SimulatedContracts } from "./support/simulated-contracts";

// S3-03: /contratos against the simulated API (spec: contracts).
type Role = keyof typeof PEOPLE;

const NO_ACCESS = "Você não tem acesso a esta página";
const EMPTY = "Nenhum contrato salvo";
const EMPTY_SENTENCE = "Os contratos entram pela triagem de documentos.";
const UNAVAILABLE = "Contratos indisponíveis";
const ORDER = [
  "Construções Ipojuca S.A.",
  "Construções Sobral S.A.",
  "Serviços Elétricos Palmares Ltda",
  "Comercial Surubim Ltda",
  "Materiais Belo Jardim S.A.",
  "Construtora Maracatu Ltda",
];
const SURUBIM_AMENDMENTS = "1 aditivo do contrato CF-2025-016";

async function signIn(page: Page, role: Role) {
  await page.getByLabel("E-mail").fill(PEOPLE[role].email);
  await page.getByLabel("Senha", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page).not.toHaveURL(/\/entrar/);
}

// prepare: what the simulated contracts answer, set before the page asks.
async function openAs(
  page: Page,
  role: Role,
  {
    path = "/contratos",
    prepare = () => undefined,
  }: { path?: string; prepare?: (contracts: SimulatedContracts) => void } = {},
) {
  let signedIn: Role | null = null;
  await simulateApi(page);
  const contracts = await simulateContracts(page, () => signedIn);
  // S3-06: the queue above the list stays empty here.
  (await simulateContractProposals(page, () => signedIn)).queue = [];
  prepare(contracts);
  await page.goto(path);
  signedIn = role;
  await signIn(page, role);
  return contracts;
}

async function expectNoViolations(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(violations).toEqual([]);
}

const table = (page: Page) => page.getByRole("table", { name: "Contratos" });
const customers = (page: Page) =>
  table(page)
    .getByRole("rowheader")
    .evaluateAll((cells) =>
      cells.map(
        (cell) => cell.firstElementChild?.firstElementChild?.textContent,
      ),
    );
const rowOf = (page: Page, customer: string) =>
  table(page).getByRole("row").filter({ hasText: customer });
const toneOf = (page: Page, customer: string, label: string) =>
  rowOf(page, customer)
    .getByText(label, { exact: true })
    .locator("xpath=ancestor::*[@data-tone][1]");

// Every visible contract number ("CF-2025-016") on the page, with the number
// of lines it takes. A number must never break, at its hyphens or elsewhere.
const brokenNumbers = (page: Page) =>
  page.evaluate(() => {
    const broken: string[] = [];
    const walker = document.createTreeWalker(
      document.body,
      NodeFilter.SHOW_TEXT,
    );
    const range = document.createRange();
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      for (const match of node.textContent!.matchAll(/CF-\d{4}-\d{3}/g)) {
        range.setStart(node, match.index);
        range.setEnd(node, match.index + match[0].length);
        const lines = new Set(
          [...range.getClientRects()]
            .filter((rect) => rect.width > 0)
            .map((rect) => Math.round(rect.top)),
        );
        if (lines.size > 1) broken.push(`${match[0]} on ${lines.size} lines`);
      }
    }
    return broken;
  });

test.describe("contracts list for the sales manager", () => {
  test("shows the six contracts in the API order, with each field and badge", async ({
    page,
  }) => {
    await openAs(page, "SALES_MANAGER");

    await expect(
      page.getByRole("heading", { level: 1, name: "Contratos" }),
    ).toBeVisible();
    await expect(
      page.getByText(
        "Ordenados pela data limite de aviso. Data limite = fim da vigência − aviso prévio.",
      ),
    ).toBeVisible();
    await expect(table(page).getByRole("rowheader")).toHaveCount(6);
    expect(await customers(page)).toEqual(ORDER);

    const palmares = rowOf(page, "Serviços Elétricos Palmares Ltda");
    await expect(palmares.getByRole("cell")).toHaveText([
      "CF-2026-005",
      "28/02/2027",
      "60 dias",
      "30/12/2026",
      "Avisar até 30/12/2026",
    ]);

    for (const [customer, label, tone] of [
      ["Construções Ipojuca S.A.", "Prazo de aviso vencido", "error"],
      ["Construções Sobral S.A.", "Avisar até 15/12/2026", "attention"],
      [
        "Serviços Elétricos Palmares Ltda",
        "Avisar até 30/12/2026",
        "attention",
      ],
      ["Comercial Surubim Ltda", "Em dia", "neutral"],
      ["Materiais Belo Jardim S.A.", "Vencido", "error"],
      ["Construtora Maracatu Ltda", "Vencido", "error"],
    ] as const) {
      await expect(toneOf(page, customer, label)).toHaveAttribute(
        "data-tone",
        tone,
      );
    }
    // The orange dot of "Avisar até" and the red of "Vencido", by computed color.
    const dot = (customer: string, label: string) =>
      toneOf(page, customer, label)
        .locator('[aria-hidden="true"]')
        .evaluate((element) => getComputedStyle(element).backgroundColor);
    expect(
      await dot("Serviços Elétricos Palmares Ltda", "Avisar até 30/12/2026"),
    ).toBe("rgb(232, 151, 26)");
    expect(await dot("Materiais Belo Jardim S.A.", "Vencido")).toBe(
      "rgb(185, 28, 28)",
    );

    await expect(
      page.getByRole("button", { name: SURUBIM_AMENDMENTS }).first(),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: /cadastr|novo contrato/i }),
    ).toHaveCount(0);
    await expectNoViolations(page);
  });

  test("shows a renewed contract in blue with its new period", async ({
    page,
  }) => {
    const contracts = await openAs(page, "SALES_MANAGER", {
      prepare: (simulated) => {
        simulated.items = [PALMARES_RENEWED];
      },
    });

    const row = rowOf(page, "Serviços Elétricos Palmares Ltda");
    await expect(row.getByRole("cell")).toHaveText([
      "CF-2026-005",
      "29/02/2028",
      "60 dias",
      "31/12/2027",
      "Renovado automaticamenteNovo período: 01/03/2027 a 29/02/2028",
    ]);
    await expect(
      toneOf(
        page,
        "Serviços Elétricos Palmares Ltda",
        "Renovado automaticamente",
      ),
    ).toHaveAttribute("data-tone", "info");
    expect(contracts.calls).toEqual(["SALES_MANAGER"]);
    await expectNoViolations(page);
  });

  test("opens the amendments by keyboard and closes them with Esc", async ({
    page,
  }) => {
    await openAs(page, "SALES_MANAGER");
    await expect(table(page).getByRole("rowheader")).toHaveCount(6);
    const button = page
      .getByRole("button", { name: SURUBIM_AMENDMENTS })
      .first();

    for (let step = 0; step < 40; step += 1) {
      if (
        await button.evaluate((element) => element === document.activeElement)
      )
        break;
      await page.keyboard.press("Tab");
    }
    await expect(button).toBeFocused();
    await expect(button).toHaveText("1 aditivo");
    await page.keyboard.press("Enter");

    const dialog = page.getByRole("dialog", {
      name: "Aditivos do CF-2025-016",
    });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText("Comercial Surubim Ltda")).toBeVisible();
    await expect(dialog.getByRole("row")).toHaveText([
      "Nº aditivoAssinado em",
      "1º03/11/2026",
    ]);
    await expectNoViolations(page);

    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    await expect(button).toBeFocused();
  });

  test("shows the empty state", async ({ page }) => {
    await openAs(page, "SALES_MANAGER", {
      prepare: (contracts) => {
        contracts.items = [];
      },
    });

    await expect(page.getByText(EMPTY, { exact: true })).toBeVisible();
    await expect(page.getByText(EMPTY_SENTENCE)).toBeVisible();
    await expectNoViolations(page);
  });

  test("shows placeholder rows, then the error, and the list after Tentar de novo", async ({
    page,
  }) => {
    const contracts = await openAs(page, "SALES_MANAGER", {
      prepare: (simulated) => {
        simulated.answer = "hold";
      },
    });

    await expect(page.getByRole("table")).toHaveAttribute("aria-busy", "true");
    contracts.answer = 500;
    contracts.release();

    await expect(page.getByText(UNAVAILABLE)).toBeVisible();
    await expect(
      page.getByText(
        "Não foi possível carregar os contratos agora. Tente de novo.",
      ),
    ).toBeVisible();
    await expectNoViolations(page);

    contracts.answer = "list";
    await page.getByRole("button", { name: "Tentar de novo" }).click();
    await expect(table(page).getByRole("rowheader")).toHaveCount(6);
    await expect(page.getByText(UNAVAILABLE)).toHaveCount(0);
  });
});

test.describe("calendar days in a time zone west of Recife", () => {
  test.use({ timezoneId: "America/Los_Angeles" });

  test("shows the same days the API sent", async ({ page }) => {
    await openAs(page, "SALES_MANAGER");

    expect(
      await page.evaluate(
        () => Intl.DateTimeFormat().resolvedOptions().timeZone,
      ),
    ).toBe("America/Los_Angeles");
    await expect(
      rowOf(page, "Serviços Elétricos Palmares Ltda").getByRole("cell"),
    ).toHaveText([
      "CF-2026-005",
      "28/02/2027",
      "60 dias",
      "30/12/2026",
      "Avisar até 30/12/2026",
    ]);
  });
});

test.describe("access", () => {
  test("the manager has Contratos before Triagem in the menu", async ({
    page,
  }) => {
    await openAs(page, "SALES_MANAGER", { path: "/" });

    const menu = page.getByRole("navigation", { name: "Menu" });
    await expect(menu.getByRole("link")).toHaveText([
      "Clientes",
      "Meus pedidos",
      "Painel",
      "Clientes em atraso",
      "Clientes em risco",
      "Contratos",
      "Triagem",
    ]);
    await menu.getByRole("link", { name: "Contratos" }).click();
    await expect(page).toHaveURL(/\/contratos$/);
    await expect(table(page).getByRole("rowheader")).toHaveCount(6);
  });

  for (const role of ["SELLER", "FINANCE", "ADMIN"] as const) {
    test(`${role} gets no menu item, the no-access state, and no contracts call`, async ({
      page,
    }) => {
      const contracts = await openAs(page, role);

      await expect(
        page.getByRole("heading", { name: NO_ACCESS }),
      ).toBeVisible();
      await expect(page).toHaveURL(/\/contratos$/);
      await expect(page.getByRole("link", { name: "Contratos" })).toHaveCount(
        0,
      );
      expect(contracts.calls).toEqual([]);
      await expectNoViolations(page);
    });
  }

  test("a signed-out person signs in first, then sees the list", async ({
    page,
  }) => {
    let signedIn: Role | null = null;
    await simulateApi(page);
    const contracts = await simulateContracts(page, () => signedIn);
    // S3-06: the queue above the list stays empty here.
    (await simulateContractProposals(page, () => signedIn)).queue = [];
    await page.goto("/contratos");

    await expect(page.getByRole("heading", { name: "Entrar" })).toBeVisible();
    expect(contracts.calls).toEqual([]);

    signedIn = "SALES_MANAGER";
    await signIn(page, "SALES_MANAGER");
    await expect(page).toHaveURL(/\/contratos$/);
    await expect(table(page).getByRole("rowheader")).toHaveCount(6);
  });
});

for (const width of [1024, 1280, 1440]) {
  test.describe(`computer at ${width}px`, () => {
    test.use({ viewport: { width, height: 900 } });

    test("contract numbers never break, in the table or the panel title", async ({
      page,
    }) => {
      await openAs(page, "SALES_MANAGER");
      await expect(table(page).getByRole("rowheader")).toHaveCount(6);
      expect(await brokenNumbers(page)).toEqual([]);

      await page
        .getByRole("button", { name: SURUBIM_AMENDMENTS })
        .filter({ visible: true })
        .click();
      await expect(
        page.getByRole("dialog", { name: "Aditivos do CF-2025-016" }),
      ).toBeVisible();
      expect(await brokenNumbers(page)).toEqual([]);
    });
  });
}

// The page, the tab bar and the panel at phone widths. With phone emulation a
// page wider than the screen can widen the layout viewport, so the three
// widths must stay the device width (as in the S3-02a triage).
for (const isMobile of [false, true]) {
  for (const width of [320, 344, 360, 375, 390, 393, 412, 414, 430]) {
    test.describe(`phone at ${width}px${isMobile ? " with phone emulation" : ""}`, () => {
      test.use({
        viewport: { width, height: 800 },
        isMobile,
        hasTouch: isMobile,
      });

      test("no sideways scroll, secondary data under the customer, tab labels on one line", async ({
        page,
      }) => {
        await openAs(page, "SALES_MANAGER");
        await expect(table(page).getByRole("rowheader")).toHaveCount(6);

        // Number, end, notice and deadline columns are gone; customer and
        // situation stay, and the four values show under the customer.
        await expect(
          table(page).getByRole("columnheader", { name: "Cliente" }),
        ).toBeVisible();
        await expect(
          table(page).getByRole("columnheader", { name: "Situação" }),
        ).toBeVisible();
        for (const name of ["Número", "Fim", "Aviso prévio", "Data limite"]) {
          await expect(
            table(page).getByRole("columnheader", { name, exact: true }),
          ).toBeHidden();
        }
        await expect(
          rowOf(page, "Serviços Elétricos Palmares Ltda").getByText(
            "CF-2026-005 · Fim 28/02/2027 · Aviso prévio 60 dias · Data limite 30/12/2026",
          ),
        ).toBeVisible();
        const narrowButton = page
          .getByRole("button", { name: SURUBIM_AMENDMENTS })
          .filter({ visible: true });
        await expect(narrowButton).toHaveCount(1);
        expect(
          (await narrowButton.boundingBox())!.height,
        ).toBeGreaterThanOrEqual(44);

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
          for (const element of document.querySelectorAll("main *, nav *")) {
            // A screen-reader-only text is 1 px wide on purpose.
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
          const tabs = [
            ...document.querySelectorAll('nav[aria-label="Abas"] a'),
          ];
          if (tabs.length !== 5) problems.push(`${tabs.length} tabs`);
          const range = document.createRange();
          for (const tab of tabs) {
            const box = tab.getBoundingClientRect();
            if (box.left < 0 || box.right > root.clientWidth) {
              problems.push(`tab "${tab.textContent}" outside the screen`);
            }
            for (const node of tab.childNodes) {
              if (node.nodeType !== Node.TEXT_NODE || !node.textContent?.trim())
                continue;
              range.selectNodeContents(node);
              if (range.getClientRects().length > 1) {
                problems.push(`"${node.textContent}" on more than one line`);
              }
              if (getComputedStyle(tab).fontSize !== "11px") {
                problems.push(
                  `"${node.textContent}" at ${getComputedStyle(tab).fontSize}`,
                );
              }
            }
          }
          // Neighbouring labels never touch.
          const labels = tabs.map((tab) => {
            const text = [...tab.childNodes].find(
              (node) => node.nodeType === Node.TEXT_NODE,
            )!;
            range.selectNodeContents(text);
            return range.getBoundingClientRect();
          });
          for (let index = 1; index < labels.length; index += 1) {
            const gap = labels[index]!.left - labels[index - 1]!.right;
            if (gap < 4)
              problems.push(
                `labels ${index - 1} and ${index} ${gap.toFixed(1)} px apart`,
              );
          }
          return problems;
        }, width);
        expect(found).toEqual([]);
        expect(await brokenNumbers(page)).toEqual([]);

        await narrowButton.click();
        const dialog = page.getByRole("dialog", {
          name: "Aditivos do CF-2025-016",
        });
        await expect(dialog).toBeVisible();
        const panel = await page.evaluate(() => ({
          scroll:
            document.documentElement.scrollWidth -
            document.documentElement.clientWidth,
          inner: window.innerWidth,
        }));
        expect(panel).toEqual({ scroll: 0, inner: width });
        expect(await brokenNumbers(page)).toEqual([]);
        await expectNoViolations(page);
      });
    });
  }
}

test.describe("four tabs stay as before", () => {
  test.use({ viewport: { width: 390, height: 800 } });

  test("the seller's tabs keep equal widths and the 12 px type", async ({
    page,
  }) => {
    await simulateApi(page);
    await page.goto("/");
    await signIn(page, "SELLER");

    const tabs = page
      .getByRole("navigation", { name: "Abas" })
      .getByRole("link");
    await expect(tabs).toHaveCount(4);
    const sizes = await tabs.evaluateAll((links) =>
      links.map((link) => ({
        width: Math.round(link.getBoundingClientRect().width * 10) / 10,
        font: getComputedStyle(link).fontSize,
      })),
    );
    expect(new Set(sizes.map(({ width }) => width)).size).toBe(1);
    expect(sizes.every(({ font }) => font === "12px")).toBe(true);
  });
});
