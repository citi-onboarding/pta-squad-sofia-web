import { describe, expect, it } from "vitest";

import {
  EVERY_ROLE,
  menuFor,
  accountFor,
  moreFor,
  newOrderFor,
  tabsFor,
  routeAccess,
  SIGN_IN_PATH,
} from "./route-access";
import type { RouteAccess } from "./route-access";

// The map as it will be when every screen exists.
const allReady: RouteAccess[] = routeAccess.map((route) => ({
  ...route,
  ready: true,
}));

// The table of the task, route by route.
const EXPECTED: [string, string[]][] = [
  ["/", ["SELLER", "SALES_MANAGER", "FINANCE", "ADMIN"]],
  ["/sem-acesso", ["SELLER", "SALES_MANAGER", "FINANCE", "ADMIN"]],
  ["/clientes", ["SELLER", "SALES_MANAGER", "FINANCE"]],
  ["/clientes/:code", ["SELLER", "SALES_MANAGER", "FINANCE"]],
  ["/pedidos/novo", ["SELLER", "SALES_MANAGER"]],
  ["/pedidos", ["SELLER", "SALES_MANAGER", "FINANCE"]],
  ["/pedidos/:id", ["SELLER", "SALES_MANAGER", "FINANCE"]],
  ["/pedidos/:id/editar", ["SELLER", "SALES_MANAGER"]],
  ["/aprovacoes", ["FINANCE"]],
  ["/painel", ["SALES_MANAGER", "FINANCE"]],
  ["/painel/atraso", ["SALES_MANAGER", "FINANCE"]],
  ["/contratos", ["SALES_MANAGER"]],
  ["/clientes-em-risco", ["SELLER", "SALES_MANAGER"]],
  ["/contratos/conferir/:documentId", ["SALES_MANAGER"]],
  ["/triagem", ["SELLER", "SALES_MANAGER"]],
  ["/usuarios", ["ADMIN"]],
  ["/auditoria", ["ADMIN"]],
  ["/trocar-senha", ["SELLER", "SALES_MANAGER", "FINANCE", "ADMIN"]],
  ["/carga-do-historico", ["ADMIN"]],
  ["/sincronizacao", ["ADMIN"]],
];

const ROLES = ["SELLER", "SALES_MANAGER", "FINANCE", "ADMIN"] as const;

describe("route map", () => {
  it("has every route of the task and no other", () => {
    expect(routeAccess.map((route) => route.path).sort()).toEqual(
      EXPECTED.map(([path]) => path).sort(),
    );
  });

  it.each(EXPECTED)("allows on %s only %j", (path, roles) => {
    const route = routeAccess.find((candidate) => candidate.path === path);

    expect([...(route?.roles ?? [])].sort()).toEqual([...roles].sort());
  });

  it("leaves the sign-in page out of the protected routes", () => {
    expect(SIGN_IN_PATH).toBe("/entrar");
    expect(routeAccess.map((route) => route.path)).not.toContain(SIGN_IN_PATH);
  });

  it("knows the four roles", () => {
    expect([...EVERY_ROLE].sort()).toEqual([...ROLES].sort());
  });
});

describe("menu", () => {
  it.each([
    [
      "SELLER",
      [
        { path: "/clientes", label: "Clientes" },
        { path: "/pedidos", label: "Meus pedidos" },
        { path: "/clientes-em-risco", label: "Clientes em risco" },
        { path: "/triagem", label: "Triagem" },
      ],
    ],
    [
      "SALES_MANAGER",
      [
        { path: "/clientes", label: "Clientes" },
        { path: "/pedidos", label: "Pedidos" },
        { path: "/painel", label: "Painel" },
        { path: "/painel/atraso", label: "Clientes em atraso" },
        { path: "/clientes-em-risco", label: "Clientes em risco" },
        { path: "/contratos", label: "Contratos" },
        { path: "/triagem", label: "Triagem" },
      ],
    ],
    [
      "FINANCE",
      [
        { path: "/clientes", label: "Clientes" },
        { path: "/pedidos", label: "Pedidos" },
        { path: "/aprovacoes", label: "Aprovações" },
        { path: "/painel", label: "Painel" },
        { path: "/painel/atraso", label: "Clientes em atraso" },
      ],
    ],
    [
      "ADMIN",
      [
        { path: "/", label: "Início" },
        { path: "/usuarios", label: "Usuários" },
        { path: "/carga-do-historico", label: "Carga do histórico" },
        { path: "/sincronizacao", label: "Sincronização com o ERP" },
        { path: "/auditoria", label: "Auditoria" },
      ],
    ],
  ] as const)("lists only the items of %s", (role, items) => {
    expect(menuFor(role, allReady)).toEqual(items);
  });

  it.each([
    ["SELLER", { path: "/pedidos/novo", label: "Novo pedido" }],
    ["SALES_MANAGER", { path: "/pedidos/novo", label: "Novo pedido" }],
    ["FINANCE", null],
    ["ADMIN", null],
  ] as const)("offers the new order to %s as %j", (role, item) => {
    expect(newOrderFor(role, allReady)).toEqual(item);
  });

  it("lists only the routes whose screen is ready", () => {
    const onlyCustomers = routeAccess.map((route) => ({
      ...route,
      ready: route.path === "/clientes",
    }));

    expect(menuFor("SELLER", onlyCustomers)).toEqual([
      { path: "/clientes", label: "Clientes" },
    ]);
    expect(newOrderFor("SELLER", onlyCustomers)).toBeNull();
  });

  // S2-05, S2-06, S2-08, S2-09, S3-02a, S3-03, and S3-07: the customer
  // screens, the new order, the finance queue, "Meus pedidos", the triage, the
  // manager's contracts, and the customers at risk exist.
  const NEW_ORDER = { path: "/pedidos/novo", label: "Novo pedido" };
  const CUSTOMERS_AND_ORDERS = [
    { path: "/clientes", label: "Clientes" },
    { path: "/pedidos", label: "Meus pedidos" },
    { path: "/clientes-em-risco", label: "Clientes em risco" },
    { path: "/triagem", label: "Triagem" },
  ];
  // S3-04: the weekly dashboard and the overdue customers, manager only.
  const MANAGER_ITEMS = [
    { path: "/clientes", label: "Clientes" },
    { path: "/pedidos", label: "Pedidos" },
    { path: "/painel", label: "Painel" },
    { path: "/painel/atraso", label: "Clientes em atraso" },
    { path: "/clientes-em-risco", label: "Clientes em risco" },
    { path: "/contratos", label: "Contratos" },
    { path: "/triagem", label: "Triagem" },
  ];
  it.each([
    ["SELLER", CUSTOMERS_AND_ORDERS, NEW_ORDER],
    ["SALES_MANAGER", MANAGER_ITEMS, NEW_ORDER],
    [
      "FINANCE",
      [
        { path: "/clientes", label: "Clientes" },
        { path: "/pedidos", label: "Pedidos" },
        { path: "/aprovacoes", label: "Aprovações" },
        { path: "/painel", label: "Painel" },
        { path: "/painel/atraso", label: "Clientes em atraso" },
      ],
      null,
    ],
    [
      "ADMIN",
      [
        { path: "/", label: "Início" },
        { path: "/usuarios", label: "Usuários" },
        { path: "/carga-do-historico", label: "Carga do histórico" },
        { path: "/sincronizacao", label: "Sincronização com o ERP" },
        { path: "/auditoria", label: "Auditoria" },
      ],
      null,
    ],
  ] as const)("offers %s only the ready screens", (role, items, newOrder) => {
    expect(menuFor(role)).toEqual(items);
    expect(newOrderFor(role)).toEqual(newOrder);
  });

  it.each([
    "/clientes",
    "/clientes/:code",
    "/pedidos/novo",
    "/pedidos/:id/editar",
    "/pedidos",
    "/aprovacoes",
  ])("marks %s as ready", (path) => {
    expect(routeAccess.find((route) => route.path === path)?.ready).toBe(true);
  });
});

// S3-02a: document triage, for the people who sell.
describe("triage", () => {
  it("opens /triagem only to sellers and sales managers, and it is ready", () => {
    const route = routeAccess.find(
      (candidate) => candidate.path === "/triagem",
    );

    expect([...(route?.roles ?? [])].sort()).toEqual(
      ["SALES_MANAGER", "SELLER"].sort(),
    );
    expect(route?.ready).toBe(true);
  });

  it.each([
    ["SELLER", true],
    ["SALES_MANAGER", true],
    ["FINANCE", false],
    ["ADMIN", false],
  ] as const)("offers Triagem in the menu of %s: %s", (role, offered) => {
    expect(menuFor(role).some((item) => item.label === "Triagem")).toBe(
      offered,
    );
  });

  it("comes last in the menu, as in the prototype", () => {
    expect(menuFor("SELLER").at(-1)).toEqual({
      path: "/triagem",
      label: "Triagem",
    });
  });
});

// The phone tab bar fits at most five tabs with one-line labels (S3-02a, and
// the manager's compact five of S3-03); what does not fit goes to the account
// menu (S3-07).
describe("tab bar and account menu", () => {
  it.each(ROLES)("keeps %s at most five tabs, with the new order", (role) => {
    const tabs = tabsFor(role);
    expect(tabs.length + (newOrderFor(role) ? 1 : 0)).toBeLessThanOrEqual(5);
  });

  it.each(ROLES)(
    "splits every menu item of %s between the tabs and the account",
    (role) => {
      expect(
        [...tabsFor(role), ...moreFor(role)].map(({ path }) => path).sort(),
      ).toEqual(
        menuFor(role)
          .map(({ path }) => path)
          .sort(),
      );
    },
  );

  it("puts the customers at risk in the account of sellers and managers", () => {
    const risk = { path: "/clientes-em-risco", label: "Clientes em risco" };
    expect(moreFor("SELLER")).toEqual([risk]);
    expect(moreFor("SALES_MANAGER")).toContainEqual(risk);
  });

  // S3-04: the manager's five tabs are already full.
  it("puts the dashboard and the overdue customers in the manager's account", () => {
    expect(moreFor("SALES_MANAGER")).toEqual([
      { path: "/painel", label: "Painel" },
      { path: "/painel/atraso", label: "Clientes em atraso" },
      { path: "/clientes-em-risco", label: "Clientes em risco" },
    ]);
  });
});

// S3-17: the dashboard and the overdue customers, for the sales manager and
// finance (PRD 4.2 and 10.1); RN-08 only bounds the seller's portfolio.
describe("dashboard", () => {
  it.each(["/painel", "/painel/atraso"])(
    "opens %s to the sales manager and finance only, and it is ready",
    (path) => {
      const route = routeAccess.find((candidate) => candidate.path === path);

      expect([...(route?.roles ?? [])].sort()).toEqual(
        ["FINANCE", "SALES_MANAGER"].sort(),
      );
      expect(route?.ready).toBe(true);
    },
  );

  it.each([
    ["SELLER", false],
    ["SALES_MANAGER", true],
    ["FINANCE", true],
    ["ADMIN", false],
  ] as const)(
    "offers Painel and Clientes em atraso in the menu of %s: %s",
    (role, offered) => {
      const labels = menuFor(role).map(({ label }) => label);
      expect(labels.includes("Painel")).toBe(offered);
      expect(labels.includes("Clientes em atraso")).toBe(offered);
    },
  );

  it("puts both in the finance account menu, keeping three tabs with Pedidos (S3-15)", () => {
    expect(moreFor("FINANCE")).toEqual([
      { path: "/painel", label: "Painel" },
      { path: "/painel/atraso", label: "Clientes em atraso" },
    ]);
    expect(tabsFor("FINANCE")).toEqual([
      { path: "/clientes", label: "Clientes" },
      { path: "/pedidos", label: "Pedidos" },
      { path: "/aprovacoes", label: "Aprovações" },
    ]);
  });
});

// S3-03: the contracts list, for the sales manager only (RN-08).
describe("contracts", () => {
  it("opens /contratos only to the sales manager, and it is ready", () => {
    const route = routeAccess.find(
      (candidate) => candidate.path === "/contratos",
    );

    expect(route?.roles).toEqual(["SALES_MANAGER"]);
    expect(route?.ready).toBe(true);
  });

  it.each([
    ["SELLER", false],
    ["SALES_MANAGER", true],
    ["FINANCE", false],
    ["ADMIN", false],
  ] as const)("offers Contratos in the menu of %s: %s", (role, offered) => {
    expect(menuFor(role).some((item) => item.label === "Contratos")).toBe(
      offered,
    );
  });

  it("comes right before Triagem, as in the prototype", () => {
    expect(menuFor("SALES_MANAGER").slice(-2)).toEqual([
      { path: "/contratos", label: "Contratos" },
      { path: "/triagem", label: "Triagem" },
    ]);
  });
});

// S3-10: user administration and the password change.
describe("user administration", () => {
  it.each(["/usuarios", "/auditoria"])(
    "opens %s only to the administrator, and it is ready",
    (path) => {
      const route = routeAccess.find((candidate) => candidate.path === path);

      expect(route?.roles).toEqual(["ADMIN"]);
      expect(route?.ready).toBe(true);
    },
  );

  it("lists Usuários right after Início and Auditoria last, with the S3-09 screens between them", () => {
    expect(menuFor("ADMIN").map((item) => item.label)).toEqual([
      "Início",
      "Usuários",
      "Carga do histórico",
      "Sincronização com o ERP",
      "Auditoria",
    ]);
  });

  it.each(["SELLER", "SALES_MANAGER", "FINANCE"] as const)(
    "offers neither Usuários nor Auditoria to %s",
    (role) => {
      const labels = menuFor(role).map((item) => item.label);

      expect(labels).not.toContain("Usuários");
      expect(labels).not.toContain("Auditoria");
    },
  );

  it.each(ROLES)(
    "keeps the administrator's items in the tab bar of the phone",
    (role) => {
      expect(tabsFor(role).length).toBeLessThanOrEqual(5);
    },
  );
});

describe("password change", () => {
  it("opens /trocar-senha to every role, and it is ready", () => {
    const route = routeAccess.find(
      (candidate) => candidate.path === "/trocar-senha",
    );

    expect([...(route?.roles ?? [])].sort()).toEqual([...ROLES].sort());
    expect(route?.ready).toBe(true);
  });

  it.each(ROLES)("offers Trocar senha in the account of %s", (role) => {
    expect(accountFor(role)).toEqual([
      { path: "/trocar-senha", label: "Trocar senha" },
    ]);
  });

  it.each(ROLES)(
    "keeps Trocar senha out of the menu and tabs of %s",
    (role) => {
      const paths = [...menuFor(role), ...tabsFor(role), ...moreFor(role)].map(
        (item) => item.path,
      );

      expect(paths).not.toContain("/trocar-senha");
    },
  );
});

// S3-09 and S3-10: the administrator has five tabs, with short labels on a phone.
describe("administrator screens", () => {
  it("offers Início, Usuários, both S3-09 screens and Auditoria as tabs, none in the account menu", () => {
    expect(tabsFor("ADMIN")).toEqual([
      { path: "/", label: "Início" },
      { path: "/usuarios", label: "Usuários" },
      { path: "/carga-do-historico", label: "Carga" },
      { path: "/sincronizacao", label: "ERP" },
      { path: "/auditoria", label: "Auditoria" },
    ]);
    expect(moreFor("ADMIN")).toEqual([]);
  });

  it.each(["SELLER", "SALES_MANAGER", "FINANCE"] as const)(
    "does not offer Início to %s",
    (role) => {
      expect(menuFor(role).map(({ path }) => path)).not.toContain("/");
    },
  );
});

// S3-15: the manager and finance see every seller's orders on /pedidos; finance
// reads them only (spec: orders — "Orders routes and menu by role").
describe("orders by role", () => {
  const rolesOf = (path: string) =>
    [...(routeAccess.find((route) => route.path === path)?.roles ?? [])].sort();

  it("opens the list and the detail to finance, read only", () => {
    expect(rolesOf("/pedidos")).toContain("FINANCE");
    expect(rolesOf("/pedidos/:id")).toContain("FINANCE");
    expect(rolesOf("/pedidos/novo")).not.toContain("FINANCE");
    expect(rolesOf("/pedidos/:id/editar")).not.toContain("FINANCE");
  });

  it.each(["/pedidos", "/pedidos/:id", "/pedidos/novo", "/pedidos/:id/editar"])(
    "keeps the administrator out of %s",
    (path) => {
      expect(rolesOf(path)).not.toContain("ADMIN");
    },
  );

  it.each([
    ["SELLER", "Meus pedidos"],
    ["SALES_MANAGER", "Pedidos"],
    ["FINANCE", "Pedidos"],
  ] as const)("calls the orders item of %s %s", (role, label) => {
    expect(menuFor(role).find((item) => item.path === "/pedidos")).toEqual({
      path: "/pedidos",
      label,
    });
  });

  it("offers no orders item to the administrator", () => {
    expect(menuFor("ADMIN").map(({ path }) => path)).not.toContain("/pedidos");
  });

  it("offers finance Pedidos between Clientes and Aprovações, as a tab", () => {
    expect(tabsFor("FINANCE").map(({ label }) => label)).toEqual([
      "Clientes",
      "Pedidos",
      "Aprovações",
    ]);
    expect(newOrderFor("FINANCE")).toBeNull();
  });
});
