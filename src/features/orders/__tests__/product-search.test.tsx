import { QueryClientProvider } from "@tanstack/react-query";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Mock } from "vitest";

import { createApiClient } from "@/shared/lib/api/create-client";
import { createQueryClient } from "@/shared/lib/query/create-query-client";
import { setErrorReporter } from "@/shared/lib/report-error";

import { ProductSearch } from "../components/product-search";
import type { IncludeInput } from "../components/product-search";

import { API_URL, cabo, disjuntor } from "./order-fixtures";

// Spec: orders — "Product search" and "Items" (quantity before any request).
// Time is fake so the 300 ms pause is controlled; fetch is injected.

type Responder = (q: string) => Response;
type OnInclude = Mock<(input: IncludeInput) => Promise<unknown>>;

function including(result: Promise<unknown> = Promise.resolve()): OnInclude {
  return vi.fn<(input: IncludeInput) => Promise<unknown>>(() => result);
}

const SYNCED_AT = "2026-12-01T14:00:00Z";

function setup({
  respond = (q: string) =>
    Response.json({
      items: q.toLowerCase().includes("cabo") ? [cabo] : [],
    }),
  onInclude = including(),
}: {
  respond?: Responder;
  onInclude?: OnInclude;
} = {}) {
  const searches: string[] = [];
  let responder = respond;
  const fetchMock = vi.fn<typeof fetch>(async (input) => {
    const url = new URL(String(input));
    if (url.pathname === "/api/v1/erp-sync/status") {
      return Response.json({ lastSuccessfulSyncAt: SYNCED_AT });
    }
    if (url.pathname === "/api/v1/products") {
      const q = url.searchParams.get("q") ?? "";
      searches.push(q);
      return responder(q);
    }
    return new Response(null, { status: 404 });
  });
  const user = userEvent.setup({
    advanceTimers: (ms) => vi.advanceTimersByTime(ms),
  });

  render(
    <QueryClientProvider client={createQueryClient()}>
      <ProductSearch
        client={createApiClient({ baseUrl: API_URL, fetch: fetchMock })}
        onInclude={onInclude}
      />
    </QueryClientProvider>,
  );

  return {
    user,
    searches,
    onInclude,
    respondWith(next: Responder) {
      responder = next;
    },
    input: () => screen.getByRole("combobox", { name: "Buscar produto" }),
  };
}

async function advance(ms: number) {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
}

async function choose(
  user: ReturnType<typeof userEvent.setup>,
  input: HTMLElement,
) {
  await user.type(input, "cabo");
  await advance(400);
  await screen.findByRole("option");
  await user.keyboard("{ArrowDown}{Enter}");
  return screen.findByRole("textbox", { name: "Quantidade" });
}

describe("ProductSearch", () => {
  let restoreReporter: () => void;

  beforeEach(() => {
    vi.useFakeTimers({
      now: new Date("2026-12-01T15:00:00Z"),
      shouldAdvanceTime: true,
    });
    restoreReporter = setErrorReporter(vi.fn());
  });

  afterEach(() => {
    restoreReporter();
    vi.useRealTimers();
  });

  it("shows the last sync badge next to the search", async () => {
    setup();
    await advance(10);

    expect(
      screen.getByText("Atualizado em 01/12/2026, 11:00"),
    ).toBeInTheDocument();
  });

  it("suggests products 300 ms after the last key, with code, description, unit, and price", async () => {
    const { user, input, searches } = setup();

    await user.type(input(), "cabo");
    await advance(200);
    expect(searches).toEqual([]);

    await advance(150);
    expect(searches).toEqual(["cabo"]);
    const option = await screen.findByRole("option", {
      name: /Cabo flexível 2,5 mm²/,
    });
    expect(within(option).getByText(/P0012/)).toBeInTheDocument();
    expect(within(option).getByText(/rolo 100 m/)).toBeInTheDocument();
    expect(within(option).getByText(/R\$\s289,90/)).toBeInTheDocument();
  });

  // Found by the end-to-end 10-item script: right after including, a fast
  // Enter picked a suggestion of the previous text.
  it("offers no suggestion of a previous text while the new one waits", async () => {
    const { user, input } = setup({
      respond: (q) =>
        Response.json({
          items: q.toLowerCase().includes("cabo") ? [cabo] : [disjuntor],
        }),
    });

    await user.type(input(), "cabo");
    await advance(400);
    expect(
      await screen.findByRole("option", { name: /Cabo flexível/ }),
    ).toBeInTheDocument();

    await user.clear(input());
    await user.type(input(), "disj");
    await advance(100);

    expect(screen.queryByRole("option")).not.toBeInTheDocument();
    await advance(300);
    expect(
      await screen.findByRole("option", { name: /Disjuntor/ }),
    ).toBeInTheDocument();
  });

  it("does not search with fewer than 2 characters", async () => {
    const { user, input, searches } = setup();

    await user.type(input(), "c");
    await advance(1_000);

    expect(searches).toEqual([]);
    expect(screen.queryByRole("option")).not.toBeInTheDocument();
  });

  it("calls the API once per pause", async () => {
    const { user, input, searches } = setup();

    await user.type(input(), "ca");
    await advance(200);
    await user.type(input(), "bo");
    await advance(400);

    expect(searches).toEqual(["cabo"]);
  });

  it("chooses a product with the arrow keys and Enter, and shows its unit next to the quantity", async () => {
    const { user, input } = setup({
      respond: () => Response.json({ items: [disjuntor, cabo] }),
    });

    await user.type(input(), "ca");
    await advance(400);
    await screen.findAllByRole("option");
    await user.keyboard("{ArrowDown}{ArrowDown}{Enter}");

    const quantity = await screen.findByRole("textbox", {
      name: "Quantidade",
    });
    expect(quantity).toHaveAccessibleDescription("rolo 100 m");
    expect(screen.getByText("Cabo flexível 2,5 mm²")).toBeInTheDocument();
  });

  it("closes the suggestions with Escape", async () => {
    const { user, input } = setup();

    await user.type(input(), "cabo");
    await advance(400);
    expect(await screen.findByRole("option")).toBeInTheDocument();
    await user.keyboard("{Escape}");

    await waitFor(() =>
      expect(screen.queryByRole("option")).not.toBeInTheDocument(),
    );
  });

  it("closes the suggestions with Tab", async () => {
    const { user, input } = setup();

    await user.type(input(), "cabo");
    await advance(400);
    expect(await screen.findByRole("option")).toBeInTheDocument();
    await user.keyboard("{Tab}");

    await waitFor(() =>
      expect(screen.queryByRole("option")).not.toBeInTheDocument(),
    );
  });

  it("says when no product is found", async () => {
    const { user, input } = setup();

    await user.type(input(), "zzz");
    await advance(400);

    expect(
      await screen.findByText(
        (_content, element) =>
          element?.getAttribute("role") === "status" &&
          element.textContent?.replace(/⁠/g, "") ===
            "Nenhum produto encontrado",
      ),
    ).toBeInTheDocument();
  });

  it("includes the chosen product with the quantity, without a price", async () => {
    const { user, input, onInclude } = setup();

    const quantity = await choose(user, input());
    await user.clear(quantity);
    await user.type(quantity, "20");
    await user.click(screen.getByRole("button", { name: "Incluir" }));

    expect(onInclude).toHaveBeenCalledTimes(1);
    expect(onInclude).toHaveBeenCalledWith({
      productCode: "P0012",
      quantity: 20,
    });
  });

  it("includes with Enter in the quantity field", async () => {
    const { user, input, onInclude } = setup();

    const quantity = await choose(user, input());
    await user.clear(quantity);
    await user.type(quantity, "5{Enter}");

    expect(onInclude).toHaveBeenCalledWith({
      productCode: "P0012",
      quantity: 5,
    });
  });

  it("starts the search again after including", async () => {
    const { user, input } = setup();

    const quantity = await choose(user, input());
    await user.type(quantity, "{Enter}");

    await waitFor(() =>
      expect(
        screen.queryByRole("textbox", { name: "Quantidade" }),
      ).not.toBeInTheDocument(),
    );
    expect(input()).toHaveValue("");
  });

  it("keeps the product and quantity when including fails", async () => {
    const { user, input } = setup({
      onInclude: vi.fn<(input: IncludeInput) => Promise<unknown>>(() =>
        Promise.reject(new Error("refused")),
      ),
    });

    const quantity = await choose(user, input());
    await user.clear(quantity);
    await user.type(quantity, "7{Enter}");

    await advance(10);
    expect(screen.getByRole("textbox", { name: "Quantidade" })).toHaveValue(
      "7",
    );
  });

  it.each(["0", "10000", "0,5", "2.5"])(
    "refuses the quantity %j before any request (RN-06)",
    async (text) => {
      const { user, input, onInclude } = setup();

      const quantity = await choose(user, input());
      await user.clear(quantity);
      await user.type(quantity, `${text}{Enter}`);

      expect(onInclude).not.toHaveBeenCalled();
      // The S2-01 TextField links its error through aria-describedby.
      expect(quantity).toHaveAttribute("aria-invalid", "true");
      expect(quantity).toHaveAccessibleDescription(
        "rolo 100 m Informe um número inteiro de 1 a 9999",
      );
    },
  );

  it("offers to try again when the search fails, and retries", async () => {
    const { user, input, respondWith } = setup({
      respond: () => new Response(null, { status: 503 }),
    });

    await user.type(input(), "cabo");
    await advance(500);

    expect(
      await screen.findByText("Não foi possível buscar agora. Tente de novo."),
    ).toBeInTheDocument();

    respondWith(() => Response.json({ items: [cabo] }));
    await user.click(screen.getByRole("button", { name: "Tentar de novo" }));

    expect(
      await screen.findByRole("option", { name: /Cabo flexível 2,5 mm²/ }),
    ).toBeInTheDocument();
  });
});
