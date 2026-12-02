import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

const NAVY = "rgb(17, 36, 59)";
const WHITE = "rgb(255, 255, 255)";
const ORANGE = "rgb(245, 166, 35)";

const NEUTRAL = { dot: "rgb(148, 163, 184)", word: "rgb(71, 85, 105)" };
const INFO = { dot: "rgb(29, 78, 216)", word: "rgb(29, 78, 216)" };
const OK = { dot: "rgb(21, 128, 61)", word: "rgb(21, 128, 61)" };
const ATTENTION = { dot: "rgb(232, 151, 26)", word: "rgb(138, 75, 0)" };
const ERROR = { dot: "rgb(185, 28, 28)", word: "rgb(185, 28, 28)" };
const CLOSED = { dot: "rgb(203, 213, 225)", word: "rgb(91, 107, 128)" };

const STATUSES = [
  ["Rascunho", NEUTRAL],
  ["Enviando", INFO],
  ["Enviado ao ERP", INFO],
  ["Faturado", OK],
  ["Erro de envio", ERROR],
  ["Recusado pelo ERP", ERROR],
  ["Bloqueado por crédito", ATTENTION],
  ["Aguardando financeiro", ATTENTION],
  ["Aprovado", INFO],
  ["Recusado pelo financeiro", ERROR],
  ["Cancelado", CLOSED],
  ["ON_HOLD", NEUTRAL],
] as const;

const FLOAT_SHADOW =
  /rgba\(17, 36, 59, 0\.06\) 0px 1px 2px 0px, rgba\(17, 36, 59, 0\.25\) 0px 24px 48px -16px$/;

const LONG_FAILURE = /^O ERP recusou/;

async function showMessage(page: Page, button: string) {
  // The keyboard is used so that focus is visible afterwards.
  const trigger = page.getByRole("button", { name: button, exact: true });
  await expect(trigger).toBeVisible();
  await trigger.focus();
  await page.keyboard.press("Enter");
}

function messageCard(page: Page, text: string | RegExp) {
  return page
    .locator('[aria-label="Mensagens"]')
    .getByText(text, { exact: true })
    .locator("..");
}

function closeButton(page: Page) {
  return page.getByRole("button", { name: "Fechar mensagem" });
}

test.beforeEach(async ({ page }) => {
  await page.goto("/design-system");
  await expect(
    page.getByRole("heading", { level: 2, name: "Mensagens", exact: true }),
  ).toBeVisible();
});

for (const [name, colors] of STATUSES) {
  test(`shows the status ${name} with the dot and word of its tone`, async ({
    page,
  }) => {
    const statuses = page.getByRole("region", { name: "Status do pedido" });
    const badge = statuses.locator("[data-tone]").filter({
      has: page.getByText(name, { exact: true }),
    });
    const dot = badge.locator('[aria-hidden="true"]');
    const word = badge.getByText(name, { exact: true });

    await expect(dot).toHaveCSS("background-color", colors.dot);
    await expect(dot).toHaveCSS("width", "8px");
    await expect(dot).toHaveCSS("height", "8px");
    await expect(dot).not.toHaveCSS("border-radius", "0px");
    await expect(word).toHaveCSS("color", colors.word);
    await expect(word).not.toHaveCSS("color", ORANGE);
    await expect(word).toHaveCSS("font-size", "13px");
    await expect(word).toHaveCSS("font-weight", "600");
    await expect(badge).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  });
}

test("shows the time of the last synchronization in small gray text", async ({
  page,
}) => {
  for (const text of [
    "Atualizado em 01/12/2026, 09:50",
    "Atualizado em: sem informação",
  ]) {
    const badge = page.getByText(text, { exact: true });

    await expect(badge).toHaveCSS("font-size", "13px");
    await expect(badge).toHaveCSS("color", "rgb(91, 107, 128)");
  }
});

test("shows a success as a green card in the center of the screen", async ({
  page,
}) => {
  await showMessage(page, "Mostrar sucesso");
  const card = messageCard(page, "Rascunho salvo");
  await closeButton(page).focus();

  await expect(card).toHaveCSS("background-color", "rgb(232, 246, 238)");
  await expect(card).toHaveCSS("border-color", OK.word);
  await expect(card).toHaveCSS("border-radius", "18px");
  await expect(card).toHaveCSS("color", NAVY);
  // The outer element scrolls, so a shadow inside it would be cut off.
  await expect(card.locator("..")).toHaveCSS("box-shadow", FLOAT_SHADOW);
  await expect(card.locator("svg")).toHaveCount(1);

  const box = await card.boundingBox();
  const size = page.viewportSize();
  expect(box).not.toBeNull();
  expect((box?.x ?? 0) + (box?.width ?? 0) / 2).toBeCloseTo(
    (size?.width ?? 0) / 2,
    -1,
  );
  expect((box?.y ?? 0) + (box?.height ?? 0) / 2).toBeCloseTo(
    (size?.height ?? 0) / 2,
    -1,
  );
});

test("shows a failure as a navy bar at the bottom of the screen", async ({
  page,
}) => {
  await showMessage(page, "Mostrar falha");
  const bar = messageCard(page, /^O ERP não respondeu/);

  await expect(bar).toHaveCSS("background-color", NAVY);
  await expect(bar).toHaveCSS("color", WHITE);
  await expect(bar.locator("..")).toHaveCSS("box-shadow", FLOAT_SHADOW);
  await expect(bar.locator("svg")).toHaveCount(1);

  const box = await bar.boundingBox();
  const size = page.viewportSize();
  expect((box?.x ?? 0) + (box?.width ?? 0) / 2).toBeCloseTo(
    (size?.width ?? 0) / 2,
    -1,
  );
  const gap = (size?.height ?? 0) - (box?.y ?? 0) - (box?.height ?? 0);
  expect(gap).toBeGreaterThanOrEqual(16);
  expect(gap).toBeLessThanOrEqual(40);
});

for (const [button, text, outline] of [
  ["Mostrar sucesso", "Rascunho salvo", NAVY],
  ["Mostrar falha", /^O ERP não respondeu/, WHITE],
] as const) {
  test(`${button}: shows focus on the X and has no accessibility violations`, async ({
    page,
  }) => {
    await showMessage(page, button);
    await closeButton(page).focus();

    await expect(closeButton(page)).toHaveCSS("outline-style", "solid");
    await expect(closeButton(page)).toHaveCSS("outline-width", "2px");
    await expect(closeButton(page)).toHaveCSS("outline-color", outline);
    await expect(messageCard(page, text)).toBeVisible();

    const accessibility = await new AxeBuilder({ page })
      .include("main")
      .include('[role="status"]')
      .include(button === "Mostrar falha" ? '[role="alert"]' : "main")
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect(accessibility.violations).toEqual([]);
  });

  test(`${button}: stays over the page when it scrolls`, async ({ page }) => {
    await showMessage(page, button);
    await closeButton(page).focus();
    const before = await messageCard(page, text).boundingBox();

    await page.evaluate(() => window.scrollTo(0, 0));

    const after = await messageCard(page, text).boundingBox();
    expect(after?.y).toBeCloseTo(before?.y ?? -1, 0);
    await expect(messageCard(page, text)).toBeInViewport();
  });
}

for (const [button, text] of [
  ["Mostrar sucesso", "Rascunho salvo"],
  ["Mostrar falha longa", LONG_FAILURE],
] as const) {
  test(`${button}: fits a 390px screen with a 44px X`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await showMessage(page, button);
    await closeButton(page).focus();

    const box = await messageCard(page, text).boundingBox();
    expect(box?.x).toBeGreaterThanOrEqual(0);
    expect((box?.x ?? 0) + (box?.width ?? 391)).toBeLessThanOrEqual(390);
    expect((box?.y ?? 0) + (box?.height ?? 845)).toBeLessThanOrEqual(844);

    const close = await closeButton(page).boundingBox();
    expect(close?.width).toBeGreaterThanOrEqual(44);
    expect(close?.height).toBeGreaterThanOrEqual(44);

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });
}

for (const button of ["Mostrar sucesso", "Mostrar falha"]) {
  test(`${button}: closes by keyboard and gives the focus back`, async ({
    page,
  }) => {
    await showMessage(page, button);
    await expect(closeButton(page)).toBeVisible();

    await page.keyboard.press("F6");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    await expect(closeButton(page)).toBeFocused();
    await page.keyboard.press("Enter");

    await expect(closeButton(page)).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: button, exact: true }),
    ).toBeFocused();
  });
}

test("keeps a success open while the browser window has no focus", async ({
  page,
}) => {
  await showMessage(page, "Mostrar sucesso");
  await expect(closeButton(page)).toBeVisible();

  await page.evaluate(() => window.dispatchEvent(new FocusEvent("blur")));
  await page.waitForTimeout(3_500);
  await expect(closeButton(page)).toBeVisible();

  await page.evaluate(() => window.dispatchEvent(new FocusEvent("focus")));
  await expect(closeButton(page)).toHaveCount(0);
});

test("never paints two messages while one replaces the other", async ({
  page,
}) => {
  await showMessage(page, "Mostrar falha");
  await expect(closeButton(page)).toBeVisible();

  const mostMessages = await page
    .getByRole("button", { name: "Mostrar falha longa", exact: true })
    .evaluate(async (button: HTMLElement) => {
      button.click();
      let most = 0;

      for (let frame = 0; frame < 12; frame += 1) {
        await new Promise(requestAnimationFrame);
        most = Math.max(
          most,
          document.querySelectorAll('[aria-label="Fechar mensagem"]').length,
        );
      }

      return most;
    });

  expect(mostMessages).toBe(1);
});

test("keeps a long message reachable with enlarged text", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.addStyleTag({
    content: '[aria-label="Mensagens"] p { font-size: 30px !important; }',
  });
  await showMessage(page, "Mostrar falha longa");

  const text = page.getByText(LONG_FAILURE);
  const start = await text.boundingBox();
  expect(start?.y).toBeGreaterThanOrEqual(0);
  await expect(closeButton(page)).toBeInViewport({ ratio: 1 });

  const message = page.locator('[aria-label="Mensagens"] [role="dialog"]');
  const canScroll = await message.evaluate(
    (element) =>
      element.scrollHeight > element.clientHeight &&
      getComputedStyle(element).overflowY === "auto",
  );
  expect(canScroll).toBe(true);
});
