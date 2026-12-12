import { QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";

import { createApiClient } from "@/shared/lib/api/create-client";
import { createQueryClient } from "@/shared/lib/query/create-query-client";
import { server } from "@/shared/testing/msw/server";

import { EVERY_ROLE, routeAccess } from "../route-access";
import { SessionUserContext } from "../session-user";
import { AppLayout } from "./app-layout";

const API_URL = "http://localhost:3001";
type Role = (typeof EVERY_ROLE)[number];

// The map as it will be when every screen exists.
const allReady = routeAccess.map((route) => ({ ...route, ready: true }));

function setUp({
  role = "SELLER" as Role,
  name = "Patrícia Lins",
  routes = allReady,
  path = "/",
  mustChangePassword = false,
} = {}) {
  const onSignOut = vi.fn();
  const user = {
    id: "00000000-0000-4000-8000-000000000001",
    name,
    email: "person@example.com",
    role,
    mustChangePassword,
  };
  const router = createMemoryRouter(
    [
      {
        path: "*",
        element: (
          <AppLayout
            apiClient={createApiClient({ baseUrl: API_URL })}
            onSignOut={onSignOut}
            routes={routes}
          />
        ),
        children: [{ path: "*", element: <main>Page</main> }],
      },
    ],
    { initialEntries: [path] },
  );
  render(
    <QueryClientProvider client={createQueryClient()}>
      <SessionUserContext value={user}>
        <RouterProvider router={router} />
      </SessionUserContext>
    </QueryClientProvider>,
  );
  return { onSignOut, router };
}

const sidebar = () => within(screen.getByRole("complementary"));
const strip = () => within(screen.getByRole("banner"));
const tabs = () => within(screen.getByRole("navigation", { name: "Abas" }));
const account = () => strip().getByRole("button", { name: /^Conta de / });

const LOGO_LINK = "DistriLux: ir para o Início";

// The menu links; the logo has tests of its own.
function links(area: ReturnType<typeof within>) {
  return area
    .queryAllByRole("link")
    .filter(
      (link: HTMLElement) => link.getAttribute("aria-label") !== LOGO_LINK,
    )
    .map((link: HTMLElement) => [link.getAttribute("href"), link.textContent]);
}

const CUSTOMERS = ["/clientes", "Clientes"];
const ORDERS = ["/pedidos", "Meus pedidos"];
// S3-15: the manager and finance see every seller's orders.
const ALL_ORDERS = ["/pedidos", "Pedidos"];
const NEW_ORDER = ["/pedidos/novo", "Novo pedido"];
const APPROVALS = ["/aprovacoes", "Aprovações"];
const RISK = ["/clientes-em-risco", "Clientes em risco"];
const TRIAGE = ["/triagem", "Triagem"];
const CONTRACTS = ["/contratos", "Contratos"];
const USERS = ["/usuarios", "Usuários"];
const AUDIT = ["/auditoria", "Auditoria"];
const CHANGE_PASSWORD = ["/trocar-senha", "Trocar senha"];
const DASHBOARD = ["/painel", "Painel"];
const OVERDUE = ["/painel/atraso", "Clientes em atraso"];
const HISTORY_LOAD = ["/carga-do-historico", "Carga do histórico"];
const ERP_SYNC = ["/sincronizacao", "Sincronização com o ERP"];
const HOME_ITEM = ["/", "Início"];
const ADMIN_TABS = [
  HOME_ITEM,
  USERS,
  ["/carga-do-historico", "Carga"],
  ["/sincronizacao", "ERP"],
  AUDIT,
];

describe("menu", () => {
  it.each<[Role, string[][]]>([
    ["SELLER", [NEW_ORDER, CUSTOMERS, ORDERS, RISK, TRIAGE, CHANGE_PASSWORD]],
    [
      "SALES_MANAGER",
      [
        NEW_ORDER,
        CUSTOMERS,
        ALL_ORDERS,
        DASHBOARD,
        OVERDUE,
        RISK,
        CONTRACTS,
        TRIAGE,
        CHANGE_PASSWORD,
      ],
    ],
    [
      "FINANCE",
      [CUSTOMERS, ALL_ORDERS, APPROVALS, DASHBOARD, OVERDUE, CHANGE_PASSWORD],
    ],
    [
      "ADMIN",
      [HOME_ITEM, USERS, HISTORY_LOAD, ERP_SYNC, AUDIT, CHANGE_PASSWORD],
    ],
  ])("in the sidebar has only the items of %s", (role, items) => {
    setUp({ role });

    expect(links(sidebar())).toEqual(items);
  });

  it.each<[Role, string[][]]>([
    // At most four tabs: "Clientes em risco" is in the account menu.
    ["SELLER", [CUSTOMERS, ORDERS, NEW_ORDER, TRIAGE]],
    ["SALES_MANAGER", [CUSTOMERS, ALL_ORDERS, NEW_ORDER, CONTRACTS, TRIAGE]],
    ["FINANCE", [CUSTOMERS, ALL_ORDERS, APPROVALS]],
    ["ADMIN", ADMIN_TABS],
  ])("in the tab bar has only the items of %s", (role, items) => {
    setUp({ role });

    expect(links(tabs())).toEqual(items);
    expect(tabs().queryByRole("button")).not.toBeInTheDocument();
  });

  // Today the customer screens (S2-05), the new order (S2-06), the finance
  // queue (S2-08), "Meus pedidos" (S2-09), the triage (S3-02a), and the
  // manager's dashboard and overdue customers (S3-04) are ready.
  it.each<[Role, string[][], string[][]]>([
    [
      "SELLER",
      [NEW_ORDER, CUSTOMERS, ORDERS, RISK, TRIAGE, CHANGE_PASSWORD],
      [CUSTOMERS, ORDERS, NEW_ORDER, TRIAGE],
    ],
    [
      "SALES_MANAGER",
      [
        NEW_ORDER,
        CUSTOMERS,
        ALL_ORDERS,
        DASHBOARD,
        OVERDUE,
        RISK,
        CONTRACTS,
        TRIAGE,
        CHANGE_PASSWORD,
      ],
      [CUSTOMERS, ALL_ORDERS, NEW_ORDER, CONTRACTS, TRIAGE],
    ],
    [
      "FINANCE",
      [CUSTOMERS, ALL_ORDERS, APPROVALS, DASHBOARD, OVERDUE, CHANGE_PASSWORD],
      [CUSTOMERS, ALL_ORDERS, APPROVALS],
    ],
  ])(
    "offers %s only the ready screens in the map of today",
    (role, side, tabItems) => {
      setUp({ role, routes: [...routeAccess] });

      expect(links(sidebar())).toEqual(side);
      expect(links(tabs())).toEqual(tabItems);
    },
  );

  it("gives ADMIN Início, Usuários, both S3-09 screens, Auditoria, and icons of their own", () => {
    setUp({ role: "ADMIN", routes: [...routeAccess] });

    expect(links(sidebar())).toEqual([
      HOME_ITEM,
      USERS,
      HISTORY_LOAD,
      ERP_SYNC,
      AUDIT,
      CHANGE_PASSWORD,
    ]);
    expect(links(tabs())).toEqual(ADMIN_TABS);
    const icons = tabs()
      .getAllByRole("link")
      .map((link) => link.querySelector("path")?.getAttribute("d"));
    expect(new Set(icons).size).toBe(5);
    expect(icons).not.toContain("M4 6h16M4 12h16M4 18h16");
  });

  it.each([
    ["/", "Início", "Início"],
    ["/sincronizacao", "Sincronização com o ERP", "ERP"],
    ["/sem-acesso", null, null],
  ])("marks at %s the page of ADMIN", (path, inMenu, inTabs) => {
    setUp({ role: "ADMIN", path, routes: [...routeAccess] });

    const current = (area: ReturnType<typeof within>) =>
      area
        .getAllByRole("link")
        .filter(
          (link: HTMLElement) => link.getAttribute("aria-current") === "page",
        )
        .map((link: HTMLElement) => link.textContent);
    expect(current(sidebar())).toEqual(inMenu ? [inMenu] : []);
    expect(current(tabs())).toEqual(inTabs ? [inTabs] : []);
  });

  it.each<Role>(["SELLER", "SALES_MANAGER", "FINANCE", "ADMIN"])(
    "takes %s home from the logo",
    async (role) => {
      const { router } = setUp({ role, path: "/sem-acesso" });

      for (const area of [strip(), sidebar()]) {
        expect(area.getByRole("link", { name: LOGO_LINK })).toHaveAttribute(
          "href",
          "/",
        );
      }
      await userEvent.click(sidebar().getByRole("link", { name: LOGO_LINK }));

      expect(router.state.location.pathname).toBe("/");
    },
  );

  // S3-02a: the triage tab makes the bar four tabs wide; at 360 px "Meus
  // pedidos" did not fit a tab in the small type (measured on Linux).
  it.each<[string, string, Role, typeof allReady]>([
    ["four tabs", "text-tag", "SELLER", allReady],
    [
      "three tabs",
      "text-small",
      "SELLER",
      allReady.map((route) =>
        route.path === "/triagem" ? { ...route, ready: false } : route,
      ),
    ],
    ["two tabs", "text-small", "FINANCE", allReady],
  ])("with %s shows the tab labels in %s", (_, type, role, routes) => {
    setUp({ role, routes });

    const labels = tabs().getAllByRole("link");
    expect(labels.length).toBeGreaterThan(0);
    for (const label of labels) {
      expect(label).toHaveClass(type);
      expect(label).not.toHaveClass(
        type === "text-tag" ? "text-small" : "text-tag",
      );
    }
  });

  // S3-03: the manager's five tabs. Equal tabs at 12 px wrap "Meus pedidos"
  // and "Novo pedido" from 320 to 416 px; each tab takes its label's width
  // plus an equal share of the rest, in the 11 px tab type (measured in
  // Chromium, task owner's choice, 2026-12-08).
  it("with five tabs sizes each tab by its label, on one line, in text-tab-compact", () => {
    setUp({ role: "SALES_MANAGER", routes: [...routeAccess] });

    const labels = tabs().getAllByRole("link");
    expect(labels).toHaveLength(5);
    for (const label of labels) {
      expect(label).toHaveClass(
        "text-tab-compact",
        "flex-auto",
        "whitespace-nowrap",
      );
      expect(label).not.toHaveClass("text-tag");
      expect(label).not.toHaveClass("text-small");
      expect(label).not.toHaveClass("flex-1");
    }
  });

  it.each<[string, Role, typeof allReady]>([
    ["four tabs", "SELLER", allReady],
    ["three tabs", "FINANCE", allReady],
  ])("with %s keeps equal tabs that may wrap", (_, role, routes) => {
    setUp({ role, routes });

    for (const label of tabs().getAllByRole("link")) {
      expect(label).toHaveClass("flex-1");
      expect(label).not.toHaveClass("flex-auto");
      expect(label).not.toHaveClass("whitespace-nowrap");
      expect(label).not.toHaveClass("text-tab-compact");
    }
  });

  it("draws Contratos with its own icon", () => {
    setUp({ role: "SALES_MANAGER", routes: [...routeAccess] });

    const iconOf = (name: string) =>
      tabs()
        .getByRole("link", { name })
        .querySelector("path")
        ?.getAttribute("d");
    expect(iconOf("Contratos")).toBeTruthy();
    expect(iconOf("Contratos")).not.toBe("M4 6h16M4 12h16M4 18h16");
    expect(iconOf("Contratos")).not.toBe(iconOf("Triagem"));
  });

  it("has no tab bar without items", () => {
    setUp({ role: "ADMIN", routes: [] });

    expect(
      screen.queryByRole("navigation", { name: "Abas" }),
    ).not.toBeInTheDocument();
  });

  it.each([
    ["/", null],
    ["/clientes", "Clientes"],
    ["/clientes/C0001", "Clientes"],
    ["/pedidos", "Meus pedidos"],
    ["/pedidos/42", "Meus pedidos"],
    ["/pedidos/novo", "Novo pedido"],
    ["/triagem", "Triagem"],
  ])("at %s marks %j as the current page", (path, label) => {
    setUp({ path });

    for (const area of [sidebar(), tabs()]) {
      const current = area
        .getAllByRole("link")
        .filter((link) => link.getAttribute("aria-current") === "page")
        .map((link) => link.textContent);
      expect(current).toEqual(label ? [label] : []);
    }
  });

  it("opens the page of the item", async () => {
    const { router } = setUp();

    await userEvent.click(sidebar().getByRole("link", { name: "Clientes" }));

    expect(router.state.location.pathname).toBe("/clientes");
  });
});

describe("who is signed in", () => {
  it.each<[Role, string]>([
    ["SELLER", "Vendedor"],
    ["SALES_MANAGER", "Gerente comercial"],
    ["FINANCE", "Financeiro"],
    ["ADMIN", "Administrador"],
  ])("shows the name and the profile of %s", (role, label) => {
    setUp({ role });

    expect(sidebar().getByText("Patrícia Lins")).toBeInTheDocument();
    expect(sidebar().getByText(label)).toBeInTheDocument();
    expect(sidebar().getByText("P")).toBeInTheDocument();
  });

  it("signs out from the sidebar", async () => {
    const { onSignOut } = setUp();

    await userEvent.click(sidebar().getByRole("button", { name: "Sair" }));

    expect(onSignOut).toHaveBeenCalledTimes(1);
  });
});

describe("top strip", () => {
  it.each([
    ["Patrícia Lins", "P"],
    ["érica", "É"],
    ["  Sérgio", "S"],
  ])(
    "has the logo and the account of %j with the initial %s",
    (name, initial) => {
      setUp({ name });

      for (const area of [strip(), sidebar()]) {
        expect(area.getByRole("img", { name: "DistriLux" })).toHaveAttribute(
          "src",
          expect.stringContaining("logo-on-light"),
        );
      }
      expect(account()).toHaveTextContent(new RegExp(`^${initial}$`));
      expect(account()).toHaveAccessibleName(`Conta de ${name.trim()}`);
    },
  );

  it("opens the name, the profile, and Sair only when asked", async () => {
    setUp({ role: "FINANCE" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(account()).toHaveAttribute("aria-expanded", "false");

    await userEvent.click(account());

    const panel = within(await screen.findByRole("dialog"));
    expect(panel.getByText("Patrícia Lins")).toBeInTheDocument();
    expect(panel.getByText("Financeiro")).toBeInTheDocument();
    expect(panel.getAllByRole("button")).toHaveLength(1);
    expect(panel.getByRole("button", { name: "Sair" })).toBeInTheDocument();
    expect(account()).toHaveAttribute("aria-expanded", "true");
  });

  it.each<[Role, string[][]]>([
    ["SELLER", [RISK, CHANGE_PASSWORD]],
    ["SALES_MANAGER", [DASHBOARD, OVERDUE, RISK, CHANGE_PASSWORD]],
    ["FINANCE", [DASHBOARD, OVERDUE, CHANGE_PASSWORD]],
    ["ADMIN", [CHANGE_PASSWORD]],
  ])(
    "offers %s in the account the menu items outside the tab bar",
    async (role, items) => {
      setUp({ role, routes: [...routeAccess] });

      await userEvent.click(account());

      const panel = within(await screen.findByRole("dialog"));
      expect(links(panel)).toEqual(items);
    },
  );

  it("closes the account when one of its items is chosen", async () => {
    setUp({ role: "SELLER", routes: [...routeAccess] });
    await userEvent.click(account());
    const panel = within(await screen.findByRole("dialog"));

    await userEvent.click(
      panel.getByRole("link", { name: "Clientes em risco" }),
    );

    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
  });

  it("signs out from the account", async () => {
    const { onSignOut } = setUp();
    await userEvent.click(account());
    const panel = within(await screen.findByRole("dialog"));

    await userEvent.click(panel.getByRole("button", { name: "Sair" }));

    expect(onSignOut).toHaveBeenCalledTimes(1);
  });

  it("opens, closes, and signs out with the keyboard alone", async () => {
    const user = userEvent.setup();
    const { onSignOut } = setUp();
    account().focus();

    await user.keyboard("{Enter}");
    expect(await screen.findByRole("dialog")).toBeInTheDocument();
    await user.keyboard("{Escape}");
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
    await waitFor(() => expect(account()).toHaveFocus());

    await user.keyboard("{Enter}");
    const panel = within(await screen.findByRole("dialog"));
    // The menu items outside the tab bar come first, then Sair.
    const items = panel.queryAllByRole("link");
    const signOut = panel.getByRole("button", { name: "Sair" });
    if (items.length > 0) {
      await waitFor(() => expect(items[0]).toHaveFocus());
      for (let step = 0; step < items.length; step += 1) await user.tab();
    }
    await waitFor(() => expect(signOut).toHaveFocus());
    await user.keyboard("{Enter}");
    expect(onSignOut).toHaveBeenCalledTimes(1);
  });
});

describe("last synchronization", () => {
  it("is read once and shown in the sidebar and right below the top strip", async () => {
    const calls = vi.fn();
    server.use(
      http.get(`${API_URL}/api/v1/erp-sync/status`, () => {
        calls();
        return HttpResponse.json({
          lastSuccessfulSyncAt: "2026-12-01T10:50:00Z",
        });
      }),
    );
    setUp();
    const text = /^Atualizado em 01\/12\/2026, 07:50$/;

    expect(await sidebar().findByText(text)).toBeInTheDocument();
    expect(strip().queryByText(text)).not.toBeInTheDocument();
    expect(screen.getByRole("banner").nextElementSibling).toHaveTextContent(
      text,
    );
    expect(screen.getAllByText(text)).toHaveLength(2);
    expect(calls).toHaveBeenCalledTimes(1);
  });

  it("keeps the layout when the time cannot be read", async () => {
    server.use(
      http.get(
        `${API_URL}/api/v1/erp-sync/status`,
        () => new HttpResponse(null, { status: 404 }),
      ),
    );
    setUp();

    expect(
      await sidebar().findByText("Atualizado em: sem informação"),
    ).toBeInTheDocument();
    expect(screen.getByRole("main")).toBeInTheDocument();
    expect(sidebar().getByRole("button", { name: "Sair" })).toBeEnabled();
  });
});

// Spec: access — "Mandatory password change": the menu offers only signing out.
describe("pending password change", () => {
  it.each<Role>(["SELLER", "SALES_MANAGER", "FINANCE", "ADMIN"])(
    "offers %s no link and no tab, only signing out",
    (role) => {
      const { onSignOut } = setUp({ role, mustChangePassword: true });

      expect(screen.queryAllByRole("link")).toEqual([]);
      expect(
        screen.queryByRole("navigation", { name: "Abas" }),
      ).not.toBeInTheDocument();
      expect(
        sidebar().getByRole("button", { name: "Sair" }),
      ).toBeInTheDocument();
      expect(onSignOut).not.toHaveBeenCalled();
      expect(screen.getByText("Page")).toBeInTheDocument();
    },
  );

  it("does not read the last synchronization of a person who cannot read it", () => {
    let asked = false;
    server.use(
      http.get(`${API_URL}/api/v1/erp-sync/status`, () => {
        asked = true;
        return HttpResponse.json({});
      }),
    );

    setUp({ mustChangePassword: true });

    expect(asked).toBe(false);
  });

  it("offers Trocar senha in the account of the phone", async () => {
    setUp({ role: "FINANCE", routes: [...routeAccess] });

    await userEvent.click(account());

    const panel = within(await screen.findByRole("dialog"));
    expect(panel.getByRole("link", { name: "Trocar senha" })).toHaveAttribute(
      "href",
      "/trocar-senha",
    );
  });
});

// S3-10: the administrator's items have an icon of their own.
describe("administrator icons", () => {
  it("draws Usuários and Auditoria each with its own icon", () => {
    setUp({ role: "ADMIN", routes: [...routeAccess] });

    const iconOf = (name: string) =>
      tabs()
        .getByRole("link", { name })
        .querySelector("path")
        ?.getAttribute("d");
    for (const name of ["Usuários", "Auditoria"]) {
      expect(iconOf(name)).toBeTruthy();
      expect(iconOf(name)).not.toBe("M4 6h16M4 12h16M4 18h16");
    }
    expect(iconOf("Usuários")).not.toBe(iconOf("Auditoria"));
  });
});
