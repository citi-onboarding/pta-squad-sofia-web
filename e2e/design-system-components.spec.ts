import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

const NAVY = "rgb(17, 36, 59)";
const WHITE = "rgb(255, 255, 255)";
const ORANGE = "rgb(245, 166, 35)";
const RED = "rgb(185, 28, 28)";
const TRANSPARENT = "rgba(0, 0, 0, 0)";

function group(page: Page, name: string) {
  return page.getByRole("region", { name, exact: true });
}

test.beforeEach(async ({ page }) => {
  await page.goto("/design-system");
  await expect(
    page.getByRole("heading", { level: 1, name: "Design system" }),
  ).toBeVisible();
});

for (const [name, background, color] of [
  ["Enviar ao ERP", ORANGE, NAVY],
  ["Tentar de novo", NAVY, WHITE],
  ["Salvar e sair", "rgb(233, 237, 242)", NAVY],
  ["Cancelar pedido", TRANSPARENT, RED],
] as const) {
  test(`button ${name}: colors, shape, and size`, async ({ page }) => {
    const button = group(page, "Botões").getByRole("button", {
      name,
      exact: true,
    });

    await expect(button).toHaveCSS("background-color", background);
    await expect(button).toHaveCSS("color", color);
    await expect(button).toHaveCSS("font-size", "15px");
    await expect(button).toHaveCSS("font-weight", "600");
    await expect(button).toHaveCSS("border-radius", "999px");
    await expect(button).toHaveCSS("padding-left", "20px");
    expect((await button.boundingBox())?.height).toBe(44);
  });
}

test("button large: size", async ({ page }) => {
  const button = group(page, "Botões").getByRole("button", {
    name: "Entrar",
    exact: true,
  });

  await expect(button).toHaveCSS("padding-left", "28px");
  expect((await button.boundingBox())?.height).toBe(56);
});

test("button pressed: shrinks to 97%", async ({ page }) => {
  const button = group(page, "Botões").getByRole("button", {
    name: "Enviar ao ERP",
    exact: true,
  });
  await button.hover();

  await page.mouse.down();
  await expect(button).toHaveCSS("scale", "0.97");
  await page.mouse.up();
  await expect(button).not.toHaveCSS("scale", "0.97");
});

test("button disabled: gray, and does not shrink", async ({ page }) => {
  const button = group(page, "Botões").getByRole("button", {
    name: "Enviar com motivo",
    exact: true,
  });

  await expect(button).toHaveCSS("background-color", "rgb(233, 237, 242)");
  await expect(button).toHaveCSS("color", "rgb(122, 135, 153)");
  await button.hover();
  await page.mouse.down();
  await expect(button).not.toHaveCSS("scale", "0.97");
  await page.mouse.up();
});

test("field: shape, label, focus, and error", async ({ page }) => {
  const fields = group(page, "Campos");
  const field = fields.getByLabel("E-mail", { exact: true });
  const invalid = fields.getByLabel("E-mail com erro", { exact: true });

  await expect(field).toHaveCSS("background-color", WHITE);
  await expect(field).toHaveCSS("border-color", "rgb(213, 221, 231)");
  await expect(field).toHaveCSS("border-radius", "12px");
  expect((await field.boundingBox())?.height).toBe(50);
  const label = fields.getByText("E-mail", { exact: true });
  await expect(label).toHaveCSS("font-size", "13px");
  await expect(label).toHaveCSS("color", NAVY);

  await field.focus();
  await expect(field).toHaveCSS("border-color", NAVY);
  await expect(field).toHaveCSS("box-shadow", /0px 0px 0px 4px/);

  await expect(invalid).toHaveCSS("border-color", RED);
  await expect(
    fields.getByText("Informe um e-mail válido", { exact: true }),
  ).toHaveCSS("color", RED);
});

test("field: typed text has at least 16px on mobile", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });

  await expect(
    group(page, "Campos").getByLabel("E-mail", { exact: true }),
  ).toHaveCSS("font-size", "16px");
});

for (const [title, background, color] of [
  ["Passa do limite em R$ 3.200,00", "rgb(255, 244, 224)", NAVY],
  ["O ERP não respondeu", "rgb(253, 236, 236)", "rgb(127, 29, 29)"],
  ["Contrato salvo", "rgb(232, 246, 238)", "rgb(20, 83, 45)"],
  ["Sua sessão expirou", "rgb(238, 243, 252)", "rgb(30, 58, 138)"],
] as const) {
  test(`alert ${title}: colors and shape`, async ({ page }) => {
    const alert = group(page, "Avisos")
      .locator('[role="alert"], [role="status"]')
      .filter({ hasText: title });

    await expect(alert).toHaveCSS("background-color", background);
    await expect(alert).toHaveCSS("color", color);
    await expect(alert).toHaveCSS("border-radius", "16px");
    await expect(alert).toHaveCSS("padding", "16px 18px");
    await expect(alert.getByText(title, { exact: true })).toHaveCSS(
      "font-weight",
      "600",
    );
  });
}

test("empty state: thin rule on top and short title", async ({ page }) => {
  const title = group(page, "Estado vazio").getByText("Nenhum pedido ainda", {
    exact: true,
  });

  await expect(title).toHaveCSS("font-size", "17px");
  await expect(title).toHaveCSS("font-family", /^"Manrope Variable"/);
  await expect(title.locator("..")).toHaveCSS("border-top-width", "1px");
  await expect(title.locator("..")).toHaveCSS(
    "border-top-color",
    "rgb(220, 227, 235)",
  );
});

test("skeleton: gray block without animation", async ({ page }) => {
  const block = group(page, "Carregando").locator('[aria-hidden="true"]');

  await expect(block.first()).toHaveCSS(
    "background-color",
    "rgb(241, 244, 248)",
  );
  await expect(block.first()).toHaveCSS("animation-name", "none");
});

test("table: header rule, row rule, and main column", async ({ page }) => {
  const table = page.getByRole("table", { name: "Pedidos de exemplo" });
  const header = table.getByRole("columnheader", { name: "Cliente" });

  await expect(header).toHaveCSS("font-size", "11px");
  await expect(header).toHaveCSS("text-transform", "uppercase");
  await expect(header).toHaveCSS("border-bottom-width", "2px");
  await expect(header).toHaveCSS("border-bottom-color", NAVY);

  const row = table.getByRole("row").nth(1);
  await expect(row.getByRole("rowheader")).toHaveCSS("font-weight", "600");
  await expect(row.getByRole("rowheader")).toHaveCSS("color", NAVY);
  await expect(row.getByRole("cell").last()).toHaveCSS("text-align", "right");
  await expect(row.getByRole("cell").last()).toHaveCSS(
    "border-bottom-color",
    "rgb(220, 227, 235)",
  );
});

test("table: the focused row shows the outline and opens with Enter", async ({
  page,
}) => {
  const table = page.getByRole("table", { name: "Pedidos de exemplo" });
  const button = table.getByRole("button").first();
  await page.keyboard.press("Tab");
  await button.focus();

  await expect(button).toHaveCSS("outline-style", "solid");
  await expect(button).toHaveCSS("outline-width", "2px");
  await page.keyboard.press("Enter");
  await expect(
    page.getByText("Aberto: Construtora Maracatu", { exact: true }),
  ).toBeVisible();
});

test("page header: entry and work titles, with actions on the right", async ({
  page,
}) => {
  const entry = page.getByText("Portal de Pedidos", { exact: true });
  const work = page.getByText("Aprovações", { exact: true });

  await expect(entry).toHaveCSS("font-size", "64px");
  await expect(work).toHaveCSS("font-size", "40px");
  await expect(work).toHaveCSS("font-weight", "800");

  const title = await work.boundingBox();
  const action = await group(page, "Cabeçalho de página")
    .getByRole("button", { name: "Atualizar" })
    .boundingBox();
  expect(action?.x).toBeGreaterThan((title?.x ?? 0) + (title?.width ?? 0));
});

test("page header: titles become smaller on mobile", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });

  for (const title of ["Portal de Pedidos", "Aprovações"]) {
    await expect(page.getByText(title, { exact: true })).toHaveCSS(
      "font-size",
      "36px",
    );
  }
});

test("section: 2px navy rule and title", async ({ page }) => {
  const section = group(page, "Botões");

  await expect(section).toHaveCSS("border-top-width", "2px");
  await expect(section).toHaveCSS("border-top-color", NAVY);
  await expect(section.getByRole("heading", { level: 2 })).toHaveCSS(
    "font-size",
    "17px",
  );
});

test("tag: gray pill with small text", async ({ page }) => {
  const tag = group(page, "Etiquetas").getByText("fonte: planilha", {
    exact: true,
  });

  await expect(tag).toHaveCSS("background-color", "rgb(241, 244, 248)");
  await expect(tag).toHaveCSS("color", "rgb(51, 65, 85)");
  await expect(tag).toHaveCSS("font-size", "12px");
  await expect(tag).toHaveCSS("border-radius", "999px");
  await expect(tag).toHaveCSS("padding", "4px 10px");
});

test("color field: navy block, white number, and circle partly outside", async ({
  page,
}) => {
  const value = group(page, "Bloco de cor").getByText("R$ 22.000,00", {
    exact: true,
  });
  const block = value.locator("..");
  const circle = block.locator('[aria-hidden="true"]');

  await expect(block).toHaveCSS("background-color", NAVY);
  await expect(block).toHaveCSS("border-radius", "18px");
  await expect(block).toHaveCSS("padding", "32px");
  await expect(value).toHaveCSS("color", WHITE);
  await expect(value).toHaveCSS("font-size", "56px");
  await expect(value).toHaveCSS("font-weight", "600");
  await expect(circle).toHaveCSS("background-color", ORANGE);

  const blockBox = await block.boundingBox();
  const circleBox = await circle.boundingBox();
  expect((circleBox?.x ?? 0) + (circleBox?.width ?? 0)).toBeGreaterThan(
    (blockBox?.x ?? 0) + (blockBox?.width ?? 0),
  );
});

test("color field: the number stays on one line on mobile", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const value = group(page, "Bloco de cor").getByText("R$ 1.385.614,00", {
    exact: true,
  });

  const lines = await value.evaluate(
    (element) => element.getClientRects().length,
  );
  const box = await value.boundingBox();
  const block = await value.locator("..").boundingBox();
  expect(lines).toBe(1);
  expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(
    (block?.x ?? 0) + (block?.width ?? 0),
  );
});

test("every control shows focus by keyboard", async ({ page }) => {
  // Without motion, the focus style is complete as soon as it is read.
  await page.emulateMedia({ reducedMotion: "reduce" });
  const missing: string[] = [];
  await page.locator("main").evaluate((main) => main.scrollIntoView());

  for (let step = 0; step < 60; step += 1) {
    await page.keyboard.press("Tab");
    const result = await page.evaluate(() => {
      const element = document.activeElement;

      if (!element || !element.closest("main")) {
        return null;
      }

      const style = getComputedStyle(element);
      const hasOutline =
        style.outlineStyle === "solid" &&
        style.outlineWidth === "2px" &&
        style.outlineColor !== "rgba(0, 0, 0, 0)";

      return {
        name: element.textContent || element.id,
        visible: hasOutline || style.boxShadow.includes("0px 0px 0px 4px"),
      };
    });

    if (result && !result.visible) {
      missing.push(result.name);
    }
  }

  expect(missing).toEqual([]);
});

for (const width of [390, 768, 1280]) {
  test(`every piece at ${width}px: no horizontal scroll and no accessibility violations`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 844 });
    await expect(group(page, "Bloco de cor")).toBeVisible();

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);

    const accessibility = await new AxeBuilder({ page })
      .include("main")
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect(accessibility.violations).toEqual([]);
  });
}

test("touch targets have at least 44px on mobile", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(group(page, "Botões")).toBeVisible();

  const small = await page
    .locator("main button, main input")
    .evaluateAll((elements) =>
      elements
        .map((element) => ({
          name: element.textContent || element.id,
          height: element.getBoundingClientRect().height,
        }))
        .filter(({ height }) => height < 44),
    );
  expect(small).toEqual([]);
});
