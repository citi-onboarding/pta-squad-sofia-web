import { QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { createMemoryRouter, Link, RouterProvider } from "react-router-dom";
import { describe, expect, it } from "vitest";

import type { UserRole } from "@/features/auth/types/session";

import { createApiClient } from "@/shared/lib/api/create-client";
import { createQueryClient } from "@/shared/lib/query/create-query-client";
import { server } from "@/shared/testing/msw/server";

import { createSearchMemory } from "../search-memory";
import type { SearchMemory } from "../search-memory";
import { SessionUserContext } from "../session-user";
import { CustomersPage } from "./customers-page";

const API_URL = "http://localhost:3001";

const MARACATU = {
  code: "C0001",
  legalName: "Construtora Maracatu Ltda",
  cnpj: "12.345.678/0001-90",
  city: "Recife",
  state: "PE",
  status: "ATIVO",
};

function open(
  role: UserRole,
  searchMemory: SearchMemory = createSearchMemory(),
) {
  const router = createMemoryRouter(
    [
      {
        path: "/clientes",
        element: (
          <CustomersPage
            apiClient={createApiClient({ baseUrl: API_URL })}
            searchMemory={searchMemory}
          />
        ),
      },
      {
        path: "/clientes/:code",
        element: (
          <>
            <p>Ficha</p>
            <Link to="/clientes">Clientes</Link>
          </>
        ),
      },
    ],
    { initialEntries: ["/clientes"] },
  );
  render(
    <QueryClientProvider client={createQueryClient()}>
      <SessionUserContext
        value={{
          id: "00000000-0000-4000-8000-000000000001",
          name: "Patrícia Lins",
          email: "patricia@example.com",
          role,
        }}
      >
        <RouterProvider router={router} />
      </SessionUserContext>
    </QueryClientProvider>,
  );
  return router;
}

describe("CustomersPage", () => {
  it("shows the search as the page's main content", async () => {
    open("SELLER");

    const main = screen.getByRole("main");
    expect(
      await screen.findByRole("heading", { level: 1, name: "Clientes" }),
    ).toBeInTheDocument();
    expect(main).toContainElement(
      screen.getByRole("combobox", { name: "Buscar cliente" }),
    );
  });

  it("opens the profile of the chosen customer", async () => {
    server.use(
      http.get(`${API_URL}/api/v1/customers`, () =>
        HttpResponse.json({ items: [MARACATU] }),
      ),
    );
    const router = open("SELLER");
    const user = userEvent.setup();

    await user.type(
      screen.getByRole("combobox", { name: "Buscar cliente" }),
      "mara",
    );
    await user.click(
      await screen.findByRole("option", { name: /Construtora Maracatu Ltda/ }),
    );

    expect(await screen.findByText("Ficha")).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/clientes/C0001");
  });

  it("tells the signed-in role to the search", async () => {
    server.use(
      http.get(`${API_URL}/api/v1/customers`, () =>
        HttpResponse.json({ items: [] }),
      ),
    );
    open("FINANCE");

    await userEvent
      .setup()
      .type(screen.getByRole("combobox", { name: "Buscar cliente" }), "zzz");

    expect(
      await screen.findByText((_text, element) =>
        Boolean(
          element?.getAttribute("role") === "status" &&
          element.textContent?.startsWith("Nenhum cliente encontrado"),
        ),
      ),
    ).not.toHaveTextContent("na sua carteira");
  });

  // Spec: "Customer list on opening" and "List and search together".
  describe("customer list", () => {
    function answerList() {
      server.use(
        http.get(`${API_URL}/api/v1/customers`, ({ request }) => {
          const q = new URL(request.url).searchParams.get("q");
          return q === null
            ? HttpResponse.json({ items: [MARACATU], total: 1 })
            : HttpResponse.json({ items: [MARACATU] });
        }),
      );
    }

    it("opens already listing the customers", async () => {
      answerList();
      open("SELLER");

      expect(
        await screen.findByText("Sua carteira tem 1 cliente."),
      ).toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: /Construtora Maracatu Ltda/ }),
      ).toBeInTheDocument();
    });

    it("opens the profile of the chosen row", async () => {
      answerList();
      const router = open("SELLER");

      await userEvent.setup().click(
        await screen.findByRole("button", {
          name: /Construtora Maracatu Ltda/,
        }),
      );

      expect(await screen.findByText("Ficha")).toBeInTheDocument();
      expect(router.state.location.pathname).toBe("/clientes/C0001");
    });

    it("hides the list while a search is typed and brings it back when cleared", async () => {
      answerList();
      open("SELLER");
      const user = userEvent.setup();
      await screen.findByText("Sua carteira tem 1 cliente.");
      const field = screen.getByRole("combobox", { name: "Buscar cliente" });

      await user.type(field, "mara");
      await screen.findByRole("option", { name: /Construtora Maracatu Ltda/ });
      expect(
        screen.queryByText("Sua carteira tem 1 cliente."),
      ).not.toBeInTheDocument();

      await user.clear(field);
      expect(
        await screen.findByText("Sua carteira tem 1 cliente."),
      ).toBeInTheDocument();
    });

    it("starts with the search result, not the list, when a search is remembered", async () => {
      answerList();
      const memory = createSearchMemory();
      memory.set("customers", "mara");
      open("SELLER", memory);

      await screen.findByRole("option", { name: /Construtora Maracatu Ltda/ });
      expect(
        screen.queryByText("Sua carteira tem 1 cliente."),
      ).not.toBeInTheDocument();
    });
  });

  // Spec: "Search kept while the session lasts".
  describe("search kept while the session lasts", () => {
    function answerMaracatu() {
      server.use(
        http.get(`${API_URL}/api/v1/customers`, () =>
          HttpResponse.json({ items: [MARACATU] }),
        ),
      );
    }

    it("brings back the last search when the person returns from a profile", async () => {
      answerMaracatu();
      const router = open("SELLER");
      const user = userEvent.setup();
      await user.type(
        screen.getByRole("combobox", { name: "Buscar cliente" }),
        "mara",
      );
      await user.click(
        await screen.findByRole("option", {
          name: /Construtora Maracatu Ltda/,
        }),
      );
      await screen.findByText("Ficha");

      await user.click(screen.getByRole("link", { name: "Clientes" }));

      expect(router.state.location.pathname).toBe("/clientes");
      expect(
        await screen.findByRole("combobox", { name: "Buscar cliente" }),
      ).toHaveValue("mara");
      expect(
        await screen.findByRole("option", {
          name: /Construtora Maracatu Ltda/,
        }),
      ).toBeInTheDocument();
    });

    it("keeps the search only in the app's memory", async () => {
      answerMaracatu();
      window.sessionStorage.clear();
      window.localStorage.clear();
      const router = open("SELLER");

      await userEvent
        .setup()
        .type(screen.getByRole("combobox", { name: "Buscar cliente" }), "mara");
      await screen.findByRole("option", { name: /Construtora Maracatu Ltda/ });

      const stored = [window.sessionStorage, window.localStorage].flatMap(
        (storage) =>
          Array.from({ length: storage.length }, (_, index) => {
            const key = storage.key(index) ?? "";
            return `${key}=${storage.getItem(key) ?? ""}`;
          }),
      );
      expect(stored.join(" ")).not.toContain("mara");
      expect(router.state.location.search).toBe("");
      expect(router.state.location.hash).toBe("");
    });

    it("starts empty after a reload, which starts a new memory", () => {
      const before = createSearchMemory();
      before.set("customers", "mara");

      open("SELLER", createSearchMemory());

      expect(
        screen.getByRole("combobox", { name: "Buscar cliente" }),
      ).toHaveValue("");
    });
  });
});
