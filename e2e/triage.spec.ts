import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";

import { PASSWORD, PEOPLE, simulateApi } from "./support/simulated-api";
import {
  ENGLISH_DETAIL,
  FOUND,
  ORDER_ID,
  OTHER_OPTION,
  PNG,
  simulateDocuments,
  syntheticPdf,
  TRIAGE_REASON,
} from "./support/simulated-documents";
import type { Outcome } from "./support/simulated-documents";

// S3-02a and S3-02b: /triagem against the simulated API.
type Role = keyof typeof PEOPLE;

const CALL = "Arraste o documento aqui ou clique para escolher";
const READING = "Lendo o documento…";
const DEFAULT_RESULT = "A leitura do documento aparece aqui";
const UNREADABLE = "Não foi possível ler este arquivo";
const SEND_FAILED = "Não foi possível enviar o documento";
const PROTECTION =
  "Os dados do documento ficam protegidos: CNPJ, endereço, CPF e RG são escondidos antes da análise.";
const PDF = syntheticPdf("contrato");

async function openAs(page: Page, role: Role, path = "/triagem") {
  await simulateApi(page);
  const documents = await simulateDocuments(page);
  await page.goto(path);
  await page.getByLabel("E-mail").fill(PEOPLE[role].email);
  await page.getByLabel("Senha", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page).not.toHaveURL(/\/entrar/);
  return documents;
}

async function expectNoViolations(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(violations).toEqual([]);
}

const result = (page: Page) => page.getByRole("region", { name: "Resultado" });

const uploadArea = (page: Page) => page.getByRole("button", { name: CALL });
const remaining = (page: Page, count: number) =>
  page.getByText(`Você pode enviar mais ${count} hoje`);

function choose(page: Page, name: string, buffer: Buffer) {
  return page.locator('input[type="file"]').setInputFiles({
    name,
    mimeType: "application/octet-stream",
    buffer,
  });
}

async function expectBlob(element: Locator) {
  await expect(element).toBeVisible();
  await expect(element).toHaveAttribute("src", /^blob:/);
}

test.describe("triage entry", () => {
  test("shows the limits, the remaining uploads and the protection line", async ({
    page,
  }) => {
    await openAs(page, "SELLER");

    await expect(
      page.getByRole("heading", { level: 1, name: "Triagem de documentos" }),
    ).toBeVisible();
    await expect(uploadArea(page)).toHaveAccessibleDescription(
      "PDF, JPG ou PNG · até 10 MB e 10 páginas",
    );
    await expect(remaining(page, 28)).toBeVisible();
    await expect(page.getByText(PROTECTION)).toBeVisible();
    await expectNoViolations(page);
  });

  for (const key of ["Enter", "Space"]) {
    test(`uploads by keyboard with ${key} and shows the PDF beside the result`, async ({
      page,
    }) => {
      const documents = await openAs(page, "SALES_MANAGER");
      await expect(remaining(page, 28)).toBeVisible();
      const release = documents.holdNextUpload();
      // Listen before the keys: Chromium starts catching the chooser only
      // after the listener exists, and Enter clicks already on key down.
      const chooser = page.waitForEvent("filechooser");

      for (let step = 0; step < 20; step += 1) {
        if (
          await uploadArea(page).evaluate((n) => n === document.activeElement)
        )
          break;
        await page.keyboard.press("Tab");
      }
      await expect(uploadArea(page)).toBeFocused();
      await page.keyboard.press(key);
      await (
        await chooser
      ).setFiles({
        name: "contrato-palmares.pdf",
        mimeType: "application/pdf",
        buffer: PDF,
      });

      await expect(page.getByRole("status")).toContainText(READING);
      await expect(uploadArea(page)).toBeDisabled();
      await expectNoViolations(page);
      release();

      await expect(page).toHaveURL(
        /\/triagem\?documento=00000000-0000-4000-8000-000000000001$/,
      );
      await expectBlob(page.getByTitle("Prévia de contrato-palmares.pdf"));
      await expect(result(page).getByText(TRIAGE_REASON)).toBeVisible();
      await expect(remaining(page, 27)).toBeVisible();
      await expect(page.getByText(READING)).toHaveCount(0);
      expect(documents.uploads).toMatchObject([
        { field: "file", filename: "contrato-palmares.pdf" },
      ]);
      expect(documents.uploads[0]?.bytes.equals(PDF)).toBe(true);
      await expectNoViolations(page);
    });
  }
});

test.describe("originals", () => {
  test("shows a photo in an image with alternative text", async ({ page }) => {
    await openAs(page, "SELLER");

    await choose(page, "pedido-foto.png", PNG);

    const photo = page.getByRole("img", {
      name: "Foto enviada: pedido-foto.png",
    });
    await expectBlob(photo);
    expect(
      await photo.evaluate((img: HTMLImageElement) => img.naturalWidth),
    ).toBe(1);
    await expect(page.getByTitle("Prévia de pedido-foto.png")).toHaveCount(0);
    await expectNoViolations(page);
  });

  test("shows the unreadable message with the original beside it", async ({
    page,
  }) => {
    const documents = await openAs(page, "SELLER");
    documents.outcomes.push("unreadable");

    await choose(page, "foto-escura.pdf", PDF);

    await expect(page.getByText(UNREADABLE)).toBeVisible();
    await expectBlob(page.getByTitle("Prévia de foto-escura.pdf"));
    // The page already says the file is unreadable: no triage.
    await expect(result(page).getByText(DEFAULT_RESULT)).toBeVisible();
    expect(documents.calls).not.toContain("POST triage");
    await expectNoViolations(page);
  });

  test("the same file twice keeps the document and the count", async ({
    page,
  }) => {
    const documents = await openAs(page, "SELLER");
    await choose(page, "contrato.pdf", PDF);
    await expect(remaining(page, 27)).toBeVisible();
    const address = page.url();

    await choose(page, "contrato.pdf", PDF);

    await expect.poll(() => documents.uploads.length).toBe(2);
    await expect(remaining(page, 27)).toBeVisible();
    expect(page.url()).toBe(address);
  });
});

test.describe("refusals", () => {
  const cases: [string, Outcome | null, Buffer, string][] = [
    [
      "a file that is not a PDF or a photo",
      null,
      Buffer.from("PK\u0003\u0004"),
      "Só aceitamos PDF, JPG ou PNG.",
    ],
    [
      "a file over 10 MB",
      { status: 413, code: "file_too_large" },
      PDF,
      "O arquivo passa de 10 MB.",
    ],
    [
      "a PDF over 10 pages",
      { status: 422, code: "pdf_page_limit_exceeded" },
      PDF,
      "O PDF passa de 10 páginas.",
    ],
    [
      "a PDF that cannot be opened",
      { status: 422, code: "pdf_cannot_open" },
      PDF,
      "Não conseguimos abrir este PDF. Ele pode estar corrompido ou protegido por senha.",
    ],
    [
      "the 31st upload of the day",
      { status: 429, code: "daily_upload_limit" },
      PDF,
      "Você atingiu o limite de envios de hoje.",
    ],
  ];

  for (const [label, outcome, file, message] of cases) {
    test(`refuses ${label} with the card's text`, async ({ page }) => {
      const documents = await openAs(page, "SELLER");
      if (outcome) documents.outcomes.push(outcome);
      await expect(remaining(page, 28)).toBeVisible();

      await choose(page, "documento.pdf", file);

      const alert = page.getByRole("alert");
      await expect(alert).toContainText(SEND_FAILED);
      await expect(alert).toContainText(message);
      await expect(page.getByText(ENGLISH_DETAIL)).toHaveCount(0);
      await expect(page.getByTitle("Prévia de documento.pdf")).toHaveCount(0);
      await expect(page).toHaveURL(/\/triagem$/);
      await expectNoViolations(page);
    });
  }

  test("sends once more after a brief reading outage", async ({ page }) => {
    const documents = await openAs(page, "SELLER");
    documents.outcomes.push({
      status: 503,
      code: "document_reading_unavailable",
    });

    await choose(page, "scan.pdf", PDF);

    await expect(page.getByText(READING)).toBeVisible();
    await expectBlob(page.getByTitle("Prévia de scan.pdf"));
    expect(documents.uploads).toHaveLength(2);
    await expect(page.getByRole("alert")).toHaveCount(0);
  });

  test("asks to resend when reading stays unavailable", async ({ page }) => {
    const documents = await openAs(page, "SELLER");
    const outage = { status: 503, code: "document_reading_unavailable" };
    documents.outcomes.push(outage, outage);

    await choose(page, "scan.pdf", PDF);

    await expect(page.getByRole("alert")).toContainText(
      "A leitura do documento está temporariamente indisponível. Reenvie o mesmo arquivo.",
      { timeout: 10_000 },
    );
    expect(documents.uploads).toHaveLength(2);
  });
});

// S3-02b, scenario Acessibilidade: the result, the options, and a failure.
test.describe("triage result", () => {
  test("shows the type, the reason, and the customer beside the original", async ({
    page,
  }) => {
    const documents = await openAs(page, "SELLER");

    await choose(page, "contrato.pdf", PDF);

    await expect(
      result(page).getByText("Contrato", { exact: true }),
    ).toBeVisible();
    await expect(result(page).getByText(TRIAGE_REASON)).toBeVisible();
    await expect(
      result(page).getByText(FOUND.name, { exact: false }),
    ).toBeVisible();
    await expect(result(page).getByText(DEFAULT_RESULT)).toHaveCount(0);
    expect(documents.calls).toContain("POST triage");
    await expectNoViolations(page);
  });

  // S3-06 (A11): a contract goes to the sales manager's review.
  test("offers the sales manager Conferir contrato on a contract", async ({
    page,
  }) => {
    await openAs(page, "SALES_MANAGER");

    await choose(page, "contrato.pdf", PDF);

    await expect(result(page).getByText(TRIAGE_REASON)).toBeVisible();
    await expect(
      result(page).getByRole("link", { name: "Conferir contrato" }),
    ).toHaveAttribute("href", /^\/contratos\/conferir\/[^/?#]+$/);
    await expect(result(page).getByText("Encaminhado à gerente")).toHaveCount(
      0,
    );
    await expectNoViolations(page);
  });

  test("asks for the customer among the options and saves the choice", async ({
    page,
  }) => {
    const documents = await openAs(page, "SELLER");
    documents.triageOutcomes.push("options");

    await choose(page, "contrato.pdf", PDF);

    const options = result(page).getByRole("list", {
      name: "Clientes possíveis",
    });
    await expect(options).toContainText(OTHER_OPTION.name);
    await expectNoViolations(page);
    await options
      .getByRole("listitem")
      .filter({ hasText: OTHER_OPTION.name })
      .getByRole("button", { name: "É este" })
      .click();

    await expect(options).toHaveCount(0);
    await expect(
      result(page).getByText(OTHER_OPTION.name, { exact: false }),
    ).toBeVisible();
    expect(documents.calls).toContain("POST customer");
    await expectNoViolations(page);
  });

  test("shows a failure in Portuguese and tries again", async ({ page }) => {
    const documents = await openAs(page, "SELLER");
    documents.triageOutcomes.push({ status: 503, code: "triage_unavailable" });

    await choose(page, "contrato.pdf", PDF);

    await expect(result(page).getByText("Triagem não concluída")).toBeVisible();
    await expect(
      result(page).getByText("A triagem automática está indisponível agora."),
    ).toBeVisible();
    await expect(page.getByText(ENGLISH_DETAIL)).toHaveCount(0);
    await expectNoViolations(page);

    await result(page).getByRole("button", { name: "Tentar de novo" }).click();

    await expect(result(page).getByText(TRIAGE_REASON)).toBeVisible();
    await expectNoViolations(page);
  });
});

test.describe("order review", () => {
  test("reviews the proposed order beside the original and opens the draft", async ({
    page,
  }) => {
    const documents = await openAs(page, "SELLER");
    documents.triageType = "ORDER";

    await choose(page, "pedido.pdf", syntheticPdf("pedido"));

    const items = result(page).getByRole("list", { name: "Itens lidos" });
    await expect(
      items.getByText("No documento: 50 interruptor simples"),
    ).toBeVisible();
    await expect(items.getByText("não fecha rolo de 100 m")).toBeVisible();
    await expect(
      items.getByText(
        "O preço do PDF é diferente do ERP; o pedido usa o preço do ERP",
      ),
    ).toBeVisible();
    await expect(
      result(page).getByText("Observação do documento, só para leitura"),
    ).toBeVisible();
    const create = result(page).getByRole("button", {
      name: "Criar rascunho e abrir o pedido",
    });
    await expect(create).toBeDisabled();
    await expectNoViolations(page);

    await items
      .getByRole("listitem")
      .nth(1)
      .getByRole("button", { name: /^Remover/ })
      .click();
    await create.click();

    await expect(page).toHaveURL(new RegExp(`/pedidos/${ORDER_ID}$`));
    expect(documents.confirmations).toEqual([
      { lines: [{ action: "keep" }, { action: "remove" }] },
    ]);
  });
});

test.describe("reload", () => {
  test("rebuilds the view from the address without uploading", async ({
    page,
  }) => {
    const documents = await openAs(page, "SELLER");
    await choose(page, "contrato.pdf", PDF);
    await expectBlob(page.getByTitle("Prévia de contrato.pdf"));
    await expect(result(page).getByText(TRIAGE_REASON)).toBeVisible();
    const before = documents.calls.length;

    await page.reload();

    await expectBlob(page.getByTitle("Prévia de contrato.pdf"));
    // The API answers a document already triaged with its saved result.
    await expect(result(page).getByText(TRIAGE_REASON)).toBeVisible();
    expect(documents.calls.slice(before).sort()).toEqual(
      ["GET file", "GET metadata", "GET quota", "POST triage"].sort(),
    );
  });

  test("says an unknown document was not found", async ({ page }) => {
    await openAs(page, "SELLER", "/triagem?documento=nao-existe");

    await expect(page.getByRole("alert")).toContainText(
      "Documento não encontrado.",
    );
    await expectNoViolations(page);
  });
});

test.describe("access", () => {
  for (const role of ["FINANCE", "ADMIN"] as const) {
    test(`${role} has no Triagem and /triagem shows no access`, async ({
      page,
    }) => {
      const documents = await openAs(page, role, "/triagem?documento=x");

      await expect(
        page.getByRole("heading", {
          name: "Você não tem acesso a esta página",
        }),
      ).toBeVisible();
      await expect(page.getByRole("link", { name: "Triagem" })).toHaveCount(0);
      expect(documents.calls).toEqual([]);
      await expectNoViolations(page);
    });
  }
});

// The page, its controls and its texts at phone widths.
// With phone emulation a page wider than the screen can widen the layout
// viewport, and then scrollWidth equals clientWidth: the screen itself must
// stay the device width.
for (const isMobile of [false, true]) {
  for (const width of [320, 344, 360, 375, 390, 393, 412, 414, 430]) {
    test.describe(`phone at ${width}px${isMobile ? " with phone emulation" : ""}`, () => {
      test.use({
        viewport: { width, height: 800 },
        isMobile,
        hasTouch: isMobile,
      });

      // The sales manager has the most menu items (S3-04, S3-07).
      for (const role of ["SELLER", "SALES_MANAGER"] as const) {
        test(`${role}: no sideways scroll, 16 px margins, one-line buttons, long names wrap`, async ({
          page,
        }) => {
          await openAs(page, role);
          const long = `${"pedido-construtora-maracatu-".repeat(4)}final.pdf`;

          await choose(page, long, PDF);
          await expectBlob(page.getByTitle(`Prévia de ${long}`));

          const found = await page.evaluate(
            ({ margin, twoLines, device }) => {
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
                problems.push(
                  `page: ${root.scrollWidth} > ${root.clientWidth}`,
                );
              }
              const main = document.querySelector("main");
              for (const element of main?.querySelectorAll("*") ?? []) {
                const box = element.getBoundingClientRect();
                if (box.width === 0) continue;
                if (
                  box.left < margin ||
                  box.right > root.clientWidth - margin
                ) {
                  problems.push(
                    `${element.tagName.toLowerCase()} at ${box.left}–${box.right}`,
                  );
                }
              }
              // Buttons and tabs: the label stays on one line. The upload area is
              // a drop zone whose call may take two lines, as in the prototype; at
              // 320 px a tab is 78 px and "Meus pedidos" may take two lines.
              const controls = document.querySelectorAll(
                'nav[aria-label="Abas"] a, main button:not([aria-describedby])',
              );
              for (const control of controls) {
                const range = document.createRange();
                for (const node of control.childNodes) {
                  if (
                    node.nodeType !== Node.TEXT_NODE ||
                    !node.textContent?.trim()
                  )
                    continue;
                  if (twoLines.includes(node.textContent)) continue;
                  range.selectNodeContents(node);
                  if (range.getClientRects().length > 1) {
                    problems.push(
                      `"${node.textContent}" on more than one line`,
                    );
                  }
                }
              }
              return problems;
            },
            {
              margin: 16,
              twoLines: width === 320 ? ["Meus pedidos"] : [],
              device: width,
            },
          );
          expect(found).toEqual([]);

          const name = page.getByText(long, { exact: true });
          const lines = await name.evaluate((element) => {
            const range = document.createRange();
            range.selectNodeContents(element);
            return range.getClientRects().length;
          });
          expect(lines).toBeGreaterThan(1);
          await expectNoViolations(page);
        });
      }
    });
  }
}
