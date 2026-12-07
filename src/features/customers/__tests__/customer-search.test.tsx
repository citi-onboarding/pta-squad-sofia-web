import { QueryClientProvider } from "@tanstack/react-query";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createApiClient } from "@/shared/lib/api/create-client";
import { createQueryClient } from "@/shared/lib/query/create-query-client";
import { setErrorReporter } from "@/shared/lib/report-error";

import { CustomerSearch } from "../components/customer-search";
import type { CustomerSearchProps } from "../components/customer-search";

import { API_URL, maracatuSummary, sobralSummary } from "./customer-fixtures";

// Spec: customers — "Search suggestions" and "Search outcomes".
// Time is fake so the 300 ms pause is controlled; fetch is injected so no real
// network tick is needed. shouldAdvanceTime keeps the fake clock moving, because
// Testing Library waits on a setTimeout(0) that it only advances under Jest.

type SearchResponder = (q: string) => Response;

const SYNCED_AT = "2026-12-01T14:00:00Z";

function json(body: unknown) {
  return Response.json(body);
}

function setup({
  role = "SELLER",
  title,
  initialText,
  respond = (q: string) =>
    json({
      items: q.toLowerCase().includes("mara") ? [maracatuSummary] : [],
    }),
}: {
  role?: CustomerSearchProps["role"];
  title?: string;
  initialText?: string;
  respond?: SearchResponder;
} = {}) {
  const onTextChange = vi.fn();
  const searches: string[] = [];
  let responder = respond;
  const fetchMock = vi.fn<typeof fetch>(async (input) => {
    const url = new URL(String(input));
    if (url.pathname === "/api/v1/erp-sync/status") {
      return json({ lastSuccessfulSyncAt: SYNCED_AT });
    }
    if (url.pathname === "/api/v1/customers") {
      const q = url.searchParams.get("q") ?? "";
      searches.push(q);
      return responder(q);
    }
    return new Response(null, { status: 404 });
  });
  const onSelect = vi.fn();
  const user = userEvent.setup({
    advanceTimers: (ms) => vi.advanceTimersByTime(ms),
  });

  render(
    <QueryClientProvider client={createQueryClient()}>
      <CustomerSearch
        client={createApiClient({ baseUrl: API_URL, fetch: fetchMock })}
        role={role}
        title={title}
        onSelect={onSelect}
        initialText={initialText}
        onTextChange={onTextChange}
      />
    </QueryClientProvider>,
  );

  return {
    user,
    onSelect,
    onTextChange,
    searches,
    respondWith(next: SearchResponder) {
      responder = next;
    },
    input: () => screen.getByRole("combobox", { name: "Buscar cliente" }),
  };
}

// Base UI ends its status text with a word joiner (U+2060) so screen readers
// announce it again; compare without it.
function statusText(text: string) {
  return (_content: string, element: Element | null) =>
    element?.getAttribute("role") === "status" &&
    element.textContent?.replace(/⁠/g, "") === text;
}

async function advance(ms: number) {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
}

describe("CustomerSearch", () => {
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

  it("shows the page title and the last sync badge", async () => {
    setup();
    await advance(10);

    expect(
      screen.getByRole("heading", { level: 1, name: "Clientes" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Atualizado em 01/12/2026, 11:00"),
    ).toBeInTheDocument();
  });

  // S2-06: the new order asks "Para qual cliente?" with this search.
  it("uses the title the page gives", async () => {
    setup({ title: "Para qual cliente?" });
    await advance(10);

    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(
      screen.getByRole("heading", { level: 1, name: "Para qual cliente?" }),
    ).toBeInTheDocument();
  });

  it("suggests customers 300 ms after the last key", async () => {
    const { user, input, searches } = setup();

    await user.type(input(), "mara");
    await advance(200);
    expect(searches).toEqual([]);

    await advance(150);
    expect(searches).toEqual(["mara"]);
    const option = await screen.findByRole("option", {
      name: /Construtora Maracatu Ltda/,
    });
    expect(within(option).getByText(/C0001/)).toBeInTheDocument();
    expect(
      within(option).getByText(/12\.345\.678\/0001-90/),
    ).toBeInTheDocument();
    expect(within(option).getByText(/Recife\/PE/)).toBeInTheDocument();
    expect(within(option).getByText("Ativo")).toBeInTheDocument();
  });

  // Spec: "Search kept while the session lasts".
  it("starts with the remembered text and shows its results again", async () => {
    const { input, searches } = setup({ initialText: "mara" });

    expect(input()).toHaveValue("mara");
    expect(
      await screen.findByRole("option", { name: /Construtora Maracatu Ltda/ }),
    ).toBeInTheDocument();
    expect(input()).toHaveFocus();
    expect(searches).toEqual(["mara"]);
  });

  it("reports each change of the text, so the page can keep it", async () => {
    const { user, input, onTextChange } = setup();

    await user.type(input(), "ma");

    expect(onTextChange).toHaveBeenLastCalledWith("ma");
  });

  it("does not search with fewer than 2 characters", async () => {
    const { user, input, searches } = setup();

    await user.type(input(), "m");
    await advance(1_000);

    expect(searches).toEqual([]);
    expect(screen.queryByRole("option")).not.toBeInTheDocument();
  });

  it("calls the API once when maracatu is typed quickly", async () => {
    const { user, input, searches } = setup();

    await user.type(input(), "ma");
    await advance(200);
    await user.type(input(), "ra");
    await advance(200);
    await user.type(input(), "catu");
    await advance(400);

    expect(searches).toEqual(["maracatu"]);
  });

  it("opens the customer chosen with the arrow keys and Enter", async () => {
    const { user, input, onSelect } = setup({
      respond: () => json({ items: [maracatuSummary, sobralSummary] }),
    });

    await user.type(input(), "constr");
    await advance(400);
    await screen.findAllByRole("option");
    await user.keyboard("{ArrowDown}{ArrowDown}{Enter}");

    await waitFor(() => expect(onSelect).toHaveBeenCalledWith("C0002"));
  });

  it("closes the suggestions with Escape", async () => {
    const { user, input } = setup();

    await user.type(input(), "mara");
    await advance(400);
    expect(await screen.findByRole("option")).toBeInTheDocument();

    await user.keyboard("{Escape}");

    await waitFor(() =>
      expect(screen.queryByRole("option")).not.toBeInTheDocument(),
    );
  });

  // WAI-ARIA combobox pattern: Tab closes the list. While it is open, Base UI
  // hides the rest of the page from assistive technology.
  it("closes the suggestions with Tab", async () => {
    const { user, input } = setup();

    await user.type(input(), "mara");
    await advance(400);
    expect(await screen.findByRole("option")).toBeInTheDocument();

    await user.keyboard("{Tab}");

    await waitFor(() =>
      expect(screen.queryByRole("option")).not.toBeInTheDocument(),
    );
  });

  it("tells a seller that nothing was found in their portfolio", async () => {
    const { user, input } = setup({ role: "SELLER" });

    await user.type(input(), "zzz");
    await advance(400);

    expect(
      await screen.findByText(
        statusText("Nenhum cliente encontrado na sua carteira"),
      ),
    ).toBeInTheDocument();
  });

  it.each(["SALES_MANAGER", "FINANCE"] as const)(
    "tells %s that nothing was found, without mentioning a portfolio",
    async (role) => {
      const { user, input } = setup({ role });

      await user.type(input(), "zzz");
      await advance(400);

      expect(
        await screen.findByText(statusText("Nenhum cliente encontrado")),
      ).toBeInTheDocument();
      expect(screen.queryByText(/na sua carteira/)).not.toBeInTheDocument();
    },
  );

  it("offers to try again when the search fails, and retries", async () => {
    const { user, input, respondWith } = setup({
      respond: () => new Response(null, { status: 503 }),
    });

    await user.type(input(), "mara");
    await advance(500);

    expect(
      await screen.findByText("Não foi possível buscar agora. Tente de novo."),
    ).toBeInTheDocument();

    respondWith(() => json({ items: [maracatuSummary] }));
    await user.click(screen.getByRole("button", { name: "Tentar de novo" }));

    expect(
      await screen.findByRole("option", { name: /Construtora Maracatu Ltda/ }),
    ).toBeInTheDocument();
  });
});
