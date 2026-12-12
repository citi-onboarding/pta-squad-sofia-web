import type { UserRole } from "@/features/auth/types/session";

export const SIGN_IN_PATH = "/entrar";
export const HOME_PATH = "/";
// Where a person with a pending password change is kept.
export const CHANGE_PASSWORD_PATH = "/trocar-senha";

export const EVERY_ROLE: readonly UserRole[] = [
  "SELLER",
  "SALES_MANAGER",
  "FINANCE",
  "ADMIN",
];

const CUSTOMERS: readonly UserRole[] = ["SELLER", "SALES_MANAGER", "FINANCE"];
const ORDERS: readonly UserRole[] = ["SELLER", "SALES_MANAGER"];
const DASHBOARD: readonly UserRole[] = ["SALES_MANAGER", "FINANCE"];
// S3-15: finance reads every order, but creates and edits none.
const ORDER_READERS: readonly UserRole[] = [...ORDERS, "FINANCE"];

export type RouteAccess = {
  path: string;
  // Who may open it. The API checks every call again.
  roles: readonly UserRole[];
  // False until the screen of the route exists.
  ready: boolean;
  // Where the route is offered; without it, it is in no menu.
  // tab: false keeps an item out of the phone tab bar, which fits four tabs
  // with one-line labels (S3-02a); the account menu offers it instead.
  // "account" is offered in the account area, not in the menu (S3-10).
  // tabLabel is a shorter label for the tab. menu.roles offers the item to
  // some of the roles that may open the route. labelOf names the item for
  // some roles instead of label (S3-15).
  menu?: {
    label: string;
    as: "item" | "new-order" | "account";
    tab?: false;
    tabLabel?: string;
    roles?: readonly UserRole[];
    labelOf?: Partial<Record<UserRole, string>>;
  };
};

export type MenuItem = { path: string; label: string };

// The only place that says who opens what: the protection and the menu read it.
export const routeAccess: readonly RouteAccess[] = [
  // S3-09: "Início" is in the menu of the administrator only. S3-10 adds
  // "Usuários" right after it.
  {
    path: HOME_PATH,
    roles: EVERY_ROLE,
    ready: true,
    menu: { label: "Início", as: "item", roles: ["ADMIN"] },
  },
  { path: "/sem-acesso", roles: EVERY_ROLE, ready: true },
  {
    path: "/clientes",
    roles: CUSTOMERS,
    ready: true,
    menu: { label: "Clientes", as: "item" },
  },
  { path: "/clientes/:code", roles: CUSTOMERS, ready: true },
  {
    path: "/pedidos/novo",
    roles: ORDERS,
    ready: true,
    menu: { label: "Novo pedido", as: "new-order" },
  },
  // S3-15: the manager and finance see every seller's orders there.
  {
    path: "/pedidos",
    roles: ORDER_READERS,
    ready: true,
    menu: {
      label: "Meus pedidos",
      as: "item",
      labelOf: { SALES_MANAGER: "Pedidos", FINANCE: "Pedidos" },
    },
  },
  { path: "/pedidos/:id", roles: ORDER_READERS, ready: true },
  { path: "/pedidos/:id/editar", roles: ORDERS, ready: true },
  {
    path: "/aprovacoes",
    roles: ["FINANCE"],
    ready: true,
    menu: { label: "Aprovações", as: "item" },
  },
  // S3-04: sales and titles of every customer. S3-17: finance reads them too
  // (PRD 4.2 and 10.1); RN-08 only bounds the seller's portfolio. The
  // manager's five tabs are full, so both go to the account menu.
  {
    path: "/painel",
    roles: DASHBOARD,
    ready: true,
    menu: { label: "Painel", as: "item", tab: false },
  },
  {
    path: "/painel/atraso",
    roles: DASHBOARD,
    ready: true,
    menu: { label: "Clientes em atraso", as: "item", tab: false },
  },
  // S3-07: customers that may stop buying, before the contracts and the triage.
  {
    path: "/clientes-em-risco",
    roles: ORDERS,
    ready: true,
    menu: { label: "Clientes em risco", as: "item", tab: false },
  },
  // S3-03: before Triagem, as in the prototype.
  {
    path: "/contratos",
    roles: ["SALES_MANAGER"],
    ready: true,
    menu: { label: "Contratos", as: "item" },
  },
  // S3-06: the review of a contract the triage proposed.
  {
    path: "/contratos/conferir/:documentId",
    roles: ["SALES_MANAGER"],
    ready: true,
  },
  // S3-02a: last in the menu, as in the prototype.
  {
    path: "/triagem",
    roles: ORDERS,
    ready: true,
    menu: { label: "Triagem", as: "item" },
  },
  // S3-10 and S3-09, the administrator: Usuários first, then the screens of the
  // history load and the ERP sync, and Auditoria last.
  {
    path: "/usuarios",
    roles: ["ADMIN"],
    ready: true,
    menu: { label: "Usuários", as: "item" },
  },
  {
    path: "/carga-do-historico",
    roles: ["ADMIN"],
    ready: true,
    menu: { label: "Carga do histórico", as: "item", tabLabel: "Carga" },
  },
  {
    path: "/sincronizacao",
    roles: ["ADMIN"],
    ready: true,
    menu: { label: "Sincronização com o ERP", as: "item", tabLabel: "ERP" },
  },
  {
    path: "/auditoria",
    roles: ["ADMIN"],
    ready: true,
    menu: { label: "Auditoria", as: "item" },
  },
  // S3-10: every role changes its own password.
  {
    path: CHANGE_PASSWORD_PATH,
    roles: EVERY_ROLE,
    ready: true,
    menu: { label: "Trocar senha", as: "account" },
  },
];

function offered(
  as: "item" | "new-order" | "account",
  role: UserRole,
  routes: readonly RouteAccess[],
  inTabs?: boolean,
): MenuItem[] {
  return routes.flatMap(({ path, roles, ready, menu }) =>
    ready &&
    menu?.as === as &&
    roles.includes(role) &&
    (menu.roles?.includes(role) ?? true) &&
    (inTabs === undefined || (menu.tab !== false) === inTabs)
      ? [
          {
            path,
            label:
              (inTabs && menu.tabLabel) || menu.labelOf?.[role] || menu.label,
          },
        ]
      : [],
  );
}

export function menuFor(role: UserRole, routes = routeAccess): MenuItem[] {
  return offered("item", role, routes);
}

// The items of the phone tab bar.
export function tabsFor(role: UserRole, routes = routeAccess): MenuItem[] {
  return offered("item", role, routes, true);
}

// The items the phone offers in the account menu instead of a tab.
export function moreFor(role: UserRole, routes = routeAccess): MenuItem[] {
  return offered("item", role, routes, false);
}

// What the account area offers besides signing out.
export function accountFor(role: UserRole, routes = routeAccess): MenuItem[] {
  return offered("account", role, routes);
}

export function newOrderFor(
  role: UserRole,
  routes = routeAccess,
): MenuItem | null {
  return offered("new-order", role, routes)[0] ?? null;
}
