import { describe, expect, it } from "vitest";

import {
  EVERY_ROLE,
  menuFor,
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
  ["/pedidos", ["SELLER", "SALES_MANAGER"]],
  ["/pedidos/:id", ["SELLER", "SALES_MANAGER"]],
  ["/pedidos/:id/editar", ["SELLER", "SALES_MANAGER"]],
  ["/aprovacoes", ["FINANCE"]],
  ["/painel", ["SALES_MANAGER", "FINANCE"]],
  ["/contratos", ["SALES_MANAGER"]],
  ["/clientes-em-risco", ["SELLER", "SALES_MANAGER"]],
  ["/triagem", ["SELLER", "SALES_MANAGER"]],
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
        { path: "/pedidos", label: "Meus pedidos" },
        { path: "/clientes-em-risco", label: "Clientes em risco" },
        { path: "/triagem", label: "Triagem" },
      ],
    ],
    [
      "FINANCE",
      [
        { path: "/clientes", label: "Clientes" },
        { path: "/aprovacoes", label: "Aprovações" },
      ],
    ],
    ["ADMIN", []],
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

  // S2-05, S2-06, S2-08, S2-09, S3-02a, and S3-07: the customer screens, the
  // new order, the finance queue, "Meus pedidos", the triage, and the
  // customers at risk exist.
  const NEW_ORDER = { path: "/pedidos/novo", label: "Novo pedido" };
  const CUSTOMERS_AND_ORDERS = [
    { path: "/clientes", label: "Clientes" },
    { path: "/pedidos", label: "Meus pedidos" },
    { path: "/clientes-em-risco", label: "Clientes em risco" },
    { path: "/triagem", label: "Triagem" },
  ];
  it.each([
    ["SELLER", CUSTOMERS_AND_ORDERS, NEW_ORDER],
    ["SALES_MANAGER", CUSTOMERS_AND_ORDERS, NEW_ORDER],
    [
      "FINANCE",
      [
        { path: "/clientes", label: "Clientes" },
        { path: "/aprovacoes", label: "Aprovações" },
      ],
      null,
    ],
    ["ADMIN", [], null],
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

// The phone tab bar fits four tabs with one-line labels (S3-02a); what does not
// fit goes to the account menu (S3-07).
describe("tab bar and account menu", () => {
  it.each(ROLES)("keeps %s at most four tabs, with the new order", (role) => {
    const tabs = tabsFor(role);
    expect(tabs.length + (newOrderFor(role) ? 1 : 0)).toBeLessThanOrEqual(4);
  });

  it.each(ROLES)(
    "splits every menu item of %s between the tabs and the account",
    (role) => {
      expect(
        [...tabsFor(role), ...moreFor(role)].sort((a, b) =>
          a.path.localeCompare(b.path),
        ),
      ).toEqual(
        [...menuFor(role)].sort((a, b) => a.path.localeCompare(b.path)),
      );
    },
  );

  it("puts the customers at risk in the account of sellers and managers", () => {
    const risk = { path: "/clientes-em-risco", label: "Clientes em risco" };
    expect(moreFor("SELLER")).toEqual([risk]);
    expect(moreFor("SALES_MANAGER")).toEqual([risk]);
    expect(moreFor("FINANCE")).toEqual([]);
  });
});
