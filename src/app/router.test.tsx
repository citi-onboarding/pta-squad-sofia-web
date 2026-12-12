import { webcrypto } from "node:crypto";

import { QueryClientProvider } from "@tanstack/react-query";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createQueryClient } from "@/shared/lib/query/create-query-client";
import { server } from "@/shared/testing/msw/server";
import { ToastProvider } from "@/shared/ui/toast";

import { palmaresProposal as PALMARES_PROPOSAL } from "@/features/contracts/__tests__/proposal-fixtures";
import {
  currentWeek as DASHBOARD_CURRENT_WEEK,
  overdueList as OVERDUE_LIST,
} from "@/features/dashboard/__tests__/dashboard-fixtures";

import { createPortalSession } from "./portal-session";
import { EVERY_ROLE, routeAccess } from "./route-access";
import { createRoutes } from "./router";

const API_URL = "http://localhost:3001";
const PASSWORD = "Fictitious#Pass1";
// The titles of the messages; each one may have a sentence below.
const REFUSED = "E-mail ou senha incorretos.";
const TOO_MANY = "Muitas tentativas.";
const UNAVAILABLE = "Não foi possível entrar agora.";
const EXPIRED = "Sua sessão expirou";
// S3-12: every home is "Início"; finance opens on its own screen.
const HOME = "Início";
const NO_ACCESS = "Você não tem acesso a esta página";
const NOT_AVAILABLE = "Esta página ainda não está disponível";
const EXPIRY = "2026-12-01T12:15:00.000Z";
const LATER = "2026-12-01T12:30:00.000Z";
const APPROVALS = "Aprovações";
// S3-12 (US-001): after signing in, each profile goes to the home of its role.
const homeTitle = (role: string) => (role === "FINANCE" ? APPROVALS : HOME);
const homeAt = (role: string) => (role === "FINANCE" ? "/aprovacoes" : "/");
const RISK_PATH = "/api/v1/risk/customers";
const BLOCKED_SUMMARY_PATH = "/api/v1/orders/blocked-summary";
type Role = (typeof EVERY_ROLE)[number];

function problem(status: number) {
  return () => HttpResponse.json({ status }, { status });
}

function issued(role: Role, accessTokenExpiresAt = EXPIRY) {
  return () =>
    HttpResponse.json({
      accessToken: "access-token",
      accessTokenExpiresAt,
      refreshToken: "refresh-token",
      refreshTokenExpiresAt: "2026-12-08T12:00:00.000Z",
      user: {
        id: "00000000-0000-4000-8000-000000000001",
        name: "Fictitious Person",
        email: "person@example.com",
        role,
      },
    });
}

function answer(
  path: "login" | "refresh" | "logout",
  respond: () => Response | Promise<Response>,
) {
  const calls = vi.fn();
  server.use(
    http.post(`${API_URL}/api/v1/auth/${path}`, () => {
      calls();
      return respond();
    }),
  );
  return calls;
}

const EMPTY_BLOCKED_SUMMARY = {
  count: 0,
  totalCents: 0,
  bySeller: [],
  generatedAt: "2026-12-02T12:00:00.000Z",
};

function answerBlockedSummary(
  respond: () => Response | Promise<Response> = () =>
    HttpResponse.json(EMPTY_BLOCKED_SUMMARY),
) {
  const calls = vi.fn<(request: Request) => void>();
  server.use(
    http.all(`${API_URL}${BLOCKED_SUMMARY_PATH}`, ({ request }) => {
      calls(request);
      return respond();
    }),
  );
  return calls;
}

const EMPTY_RISK = { calculatedAt: null, items: [] };

function answerRisk(
  respond: () => Response | Promise<Response> = () =>
    HttpResponse.json(EMPTY_RISK),
) {
  const calls = vi.fn<(request: Request) => void>();
  server.use(
    http.get(`${API_URL}${RISK_PATH}`, ({ request }) => {
      calls(request);
      return respond();
    }),
  );
  return calls;
}

async function returnToPortalTab() {
  const visibility = vi.spyOn(document, "visibilityState", "get");
  try {
    for (const state of ["hidden", "visible"] as const) {
      visibility.mockReturnValue(state);
      await act(() => {
        window.dispatchEvent(new Event("visibilitychange"));
      });
    }
  } finally {
    visibility.mockRestore();
  }
}

function storeSession() {
  window.sessionStorage.setItem(
    "distrilux.session",
    JSON.stringify({
      refreshToken: "refresh-token",
      refreshTokenExpiresAt: "2026-12-08T12:00:00.000Z",
    }),
  );
}

type Entry = string | { pathname: string; state: unknown };

function open(...entries: Entry[]) {
  let current = new Date("2026-12-01T12:00:00.000Z");
  const queryClient = createQueryClient();
  const { session, apiClient } = createPortalSession({
    baseUrl: API_URL,
    queryClient,
    storage: window.sessionStorage,
    now: () => current,
    digest: (data) => webcrypto.subtle.digest("SHA-256", data),
  });
  const router = createMemoryRouter(createRoutes({ session, apiClient }), {
    initialEntries: entries,
  });
  render(
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <RouterProvider router={router} />
      </ToastProvider>
    </QueryClientProvider>,
  );
  return {
    router,
    session,
    queryClient,
    at() {
      const { pathname, search, hash } = router.state.location;
      return `${pathname}${search}${hash}`;
    },
    async expire() {
      answer("refresh", problem(401));
      current = new Date(EXPIRY);
      await act(async () => {
        await session.getAuthHeaders().catch(() => undefined);
      });
    },
  };
}

const heading = (name: string) => screen.findByRole("heading", { name });

async function submit() {
  const user = userEvent.setup();
  const email = await screen.findByLabelText("E-mail de trabalho");
  const password = screen.getByLabelText("Senha");
  // Pasting keeps each sign-in fast enough for the runs with coverage.
  await user.clear(email);
  await user.paste("person@example.com");
  await user.clear(password);
  await user.paste(PASSWORD);
  await user.click(screen.getByRole("button", { name: "Entrar no portal" }));
}

async function openAs(role: Role, ...entries: Entry[]) {
  answer("login", issued(role));
  const opened = open(...entries);
  await submit();
  // Hidden too: a modal panel (the order detail) may already cover the layout.
  await screen.findByRole("banner", { hidden: true });
  return opened;
}

// A profile as the customers API (S2-05) answers it.
// S3-04: an empty week of the weekly dashboard.
const DASHBOARD_WEEK = {
  week: { start: "2026-11-30", end: "2026-12-06" },
  previousWeek: { start: "2026-11-23", end: "2026-11-29" },
  salesCents: 0,
  previousSalesCents: 0,
  changeCents: 0,
  changePercent: null,
  portalOrders: { count: 0, totalCents: 0 },
  bySeller: [],
  byState: [],
  lastSuccessfulSyncAt: null,
};

const CUSTOMER_PROFILE = {
  customer: {
    code: "C0001",
    legalName: "Construtora Maracatu Ltda",
    cnpj: "12.345.678/0001-90",
    city: "Recife",
    state: "PE",
    segment: "Construção",
    status: "ATIVO",
  },
  seller: { code: "V07", name: "Patrícia Lins" },
  credit: {
    creditLimitCents: 5_000_000,
    unpaidReceivablesCents: 1_500_000,
    sentOrdersWithoutReceivablesCents: 500_000,
    approvedOrSendingOrdersCents: 800_000,
    availableCreditCents: 2_200_000,
  },
  overdueReceivablesCents: 0,
  overdueReceivables: [],
  spreadsheetReceivables: [],
  spreadsheetExportedOn: "2026-11-06",
};

// A draft as the orders API (S2-06) answers it.
const ORDER_DRAFT = {
  id: "6f1c2b9e-0d4a-4c7e-9f3b-2a8d5e7c1b40",
  status: "DRAFT",
  contentVersion: 1,
  customer: {
    code: "C0001",
    legalName: "Construtora Maracatu Ltda",
    status: "ATIVO",
  },
  items: [],
  totalCents: 0,
  availableCents: 2_200_000,
};

const concrete = (path: string) =>
  path
    .replace(":code", "C0001")
    .replace(":documentId", "doc-1")
    .replace(":id", "42");

beforeEach(() => {
  // The opening of S2-X1 has its own tests; these start without it.
  window.matchMedia = vi.fn().mockReturnValue({ matches: true });
  window.sessionStorage.clear();
  answerBlockedSummary();
  // S3-12: the seller home reads the portfolio at risk; finance opens on the
  // approvals queue.
  answerRisk();
  server.use(
    http.get(`${API_URL}/api/v1/approvals`, () =>
      HttpResponse.json({ items: [] }),
    ),
    // The manager's home also lists contract notices (S3-16).
    http.get(`${API_URL}/api/v1/contracts/notices`, () =>
      HttpResponse.json({ items: [] }),
    ),
  );
  // The administrator home asks for both reports (S3-09).
  server.use(
    http.get(`${API_URL}/api/v1/admin/history-load`, () =>
      HttpResponse.json({ status: 404 }, { status: 404 }),
    ),
    http.get(`${API_URL}/api/v1/admin/sync-runs`, () =>
      HttpResponse.json({ lastSuccessAt: null, syncRuns: [], jobRuns: [] }),
    ),
  );
});

describe("sign-in page", () => {
  it("is shown outside the layout to a person without a session", async () => {
    const { at } = open("/");

    expect(await heading("Entrar")).toBeInTheDocument();
    // The white logo, on the navy block.
    expect(screen.getByRole("img", { name: "DistriLux" })).toHaveAttribute(
      "src",
      expect.stringContaining("logo-on-dark"),
    );
    expect(at()).toBe("/entrar");
    expect(screen.queryByRole("banner")).not.toBeInTheDocument();
    expect(screen.queryByText(EXPIRED)).not.toBeInTheDocument();
  });

  it.each(EVERY_ROLE)(
    "takes %s to the home, inside the layout",
    async (role) => {
      const { at, router } = await openAs(role, "/entrar");

      expect(await heading(homeTitle(role))).toBeInTheDocument();
      expect(
        within(screen.getByRole("banner")).getByRole("img", {
          name: "DistriLux",
        }),
      ).toBeInTheDocument();
      expect(at()).toBe(homeAt(role));
      // The sign-in page does not stay behind the home in the history.
      expect(router.state.historyAction).toBe("REPLACE");
    },
  );

  it("takes the person back to the whole address that was asked", async () => {
    // Any page of the sales manager: /contratos is the contracts list (S3-03).
    const { at, router } = await openAs(
      "SALES_MANAGER",
      "/contratos?status=aberto#lista",
    );

    expect(await heading("Contratos")).toBeInTheDocument();
    expect(at()).toBe("/contratos?status=aberto#lista");
    expect(router.state.historyAction).toBe("REPLACE");
  });

  it.each([
    "//example.com",
    "//",
    "//[",
    "//example.com/pedidos",
    "/\\example.com",
    "/..//example.com",
    "/	/example.com",
    "https://example.com",
    "javascript:alert(1)",
    "pedidos",
    "",
    "/entrar",
    "/entrar?x=1",
    "/Entrar/",
    42,
    null,
  ])("takes the person home when the kept page is %j", async (from) => {
    const { at } = await openAs("SELLER", {
      pathname: "/entrar",
      state: { from },
    });

    expect(await heading(HOME)).toBeInTheDocument();
    expect(at()).toBe("/");
  });

  it("leads a signed-in person to the home", async () => {
    const { at, router } = await openAs("SELLER", "/pedidos");

    await act(() => router.navigate("/entrar"));

    expect(await heading(HOME)).toBeInTheDocument();
    expect(at()).toBe("/");
  });

  it("still shows the expired message when the sign-in page is reloaded", async () => {
    open({ pathname: "/entrar", state: { reason: "expired" } });

    expect(await screen.findByText(EXPIRED)).toBeInTheDocument();
  });

  it("ignores a navigation state it does not know", async () => {
    open({ pathname: "/entrar", state: { reason: "other", extra: 1 } });

    expect(await heading("Entrar")).toBeInTheDocument();
    expect(screen.queryByText(EXPIRED)).not.toBeInTheDocument();
  });

  it("shows the same message to every refusal until the fifth", async () => {
    answer("login", problem(401));
    const { session } = open("/entrar");

    for (let refusal = 1; refusal <= 4; refusal += 1) {
      await submit();
      expect((await screen.findByRole("status")).textContent).toBe(REFUSED);
      expect(session.tooManyAttemptsTimeLeft()).toBe(0);
    }
    await submit();

    expect((await screen.findByRole("alert")).textContent).toBe(
      `${TOO_MANY}Aguarde 15 minutos e tente de novo.`,
    );
    expect(session.tooManyAttemptsTimeLeft()).toBe(15 * 60 * 1000);
  });

  it("signs in during the too-many-attempts message", async () => {
    answer("login", problem(401));
    const { at } = open("/entrar");
    for (let refusal = 1; refusal <= 5; refusal += 1) {
      await submit();
      await screen.findByText(refusal < 5 ? REFUSED : TOO_MANY);
    }
    expect(screen.getByText(TOO_MANY)).toBeInTheDocument();

    answer("login", issued("SELLER"));
    await submit();

    expect(await heading(HOME)).toBeInTheDocument();
    expect(at()).toBe("/");
  });

  it.each([400, 429, 500])(
    "treats %i as an unavailable service",
    async (status) => {
      answer("login", problem(status));
      open("/entrar");

      await submit();

      expect(await screen.findByText(UNAVAILABLE)).toBeInTheDocument();
    },
  );

  it("treats no network as an unavailable service", async () => {
    answer("login", () => HttpResponse.error());
    open("/entrar");

    await submit();

    expect(await screen.findByText(UNAVAILABLE)).toBeInTheDocument();
  });

  it("shows nothing of an unexpected answer", async () => {
    answer("login", () => HttpResponse.json({ accessToken: "leaked-token" }));
    open("/entrar");

    await submit();

    expect(await screen.findByText(UNAVAILABLE)).toBeInTheDocument();
    expect(document.body.innerHTML).not.toContain("leaked-token");
  });

  it("leaves the access token and the password out of everywhere", async () => {
    const { at, router } = await openAs("SELLER", "/pedidos");

    const everywhere = JSON.stringify([
      { ...window.sessionStorage },
      document.cookie,
      at(),
      router.state.location.state,
      document.body.innerHTML,
    ]);
    expect(everywhere).not.toContain("access-token");
    expect(everywhere).not.toContain(PASSWORD);
    expect(Object.keys(window.sessionStorage)).toEqual(["distrilux.session"]);
    expect(window.localStorage).toHaveLength(0);
  });
});

describe("protected pages", () => {
  const COMBINATIONS = routeAccess.flatMap((route) =>
    EVERY_ROLE.map((role) => [role, route.path, route.roles] as const),
  );

  // S3-06: the contract review shows the PDF through a blob: address.
  beforeEach(() => {
    vi.stubGlobal(
      "URL",
      Object.assign(URL, {
        createObjectURL: () => "blob:http://localhost/1",
        revokeObjectURL: vi.fn(),
      }),
    );
    return () => vi.unstubAllGlobals();
  });

  it.each(COMBINATIONS)(
    "%s on %s gets what the map says, at the same address",
    async (role, path, roles) => {
      const screens: Record<string, string> = {
        "/": homeTitle(role),
        "/carga-do-historico": "Carga do histórico",
        "/sincronizacao": "Sincronização com o ERP",
        "/sem-acesso": NO_ACCESS,
        "/painel": "Painel",
        "/painel/atraso": "Clientes em atraso",
        "/contratos": "Contratos",
        "/contratos/conferir/:documentId": "Conferir contrato",
        "/clientes": "Clientes",
        "/clientes/:code": "Construtora Maracatu Ltda",
        "/pedidos/novo": "Para qual cliente?",
        "/pedidos/:id/editar": "Novo pedido",
        // S3-15: the manager and finance see every seller's orders.
        "/pedidos": role === "SELLER" ? "Meus pedidos" : "Pedidos",
        "/pedidos/:id": role === "SELLER" ? "Meus pedidos" : "Pedidos",
        "/triagem": "Triagem de documentos",
        "/clientes-em-risco": "Clientes em risco",
        "/aprovacoes": "Aprovações",
        "/usuarios": "Usuários",
        "/auditoria": "Auditoria",
        "/trocar-senha": "Trocar senha",
      };
      server.use(
        http.get(`${API_URL}/api/v1/users`, () =>
          HttpResponse.json({ users: [] }),
        ),
        http.get(`${API_URL}/api/v1/admin/audit-events`, () =>
          HttpResponse.json({ events: [] }),
        ),
        http.get(`${API_URL}/api/v1/customers/C0001`, () =>
          HttpResponse.json(CUSTOMER_PROFILE),
        ),
        http.get(`${API_URL}/api/v1/orders/sellers`, () =>
          HttpResponse.json({ sellers: [] }),
        ),
        http.get(`${API_URL}/api/v1/orders/42`, () =>
          HttpResponse.json(ORDER_DRAFT),
        ),
        http.get(`${API_URL}/api/v1/orders`, () =>
          HttpResponse.json({ items: [], page: 1, pageSize: 20, total: 0 }),
        ),
        http.get(`${API_URL}/api/v1/documents/quota`, () =>
          HttpResponse.json({ limit: 30, usedToday: 0 }),
        ),
        http.get(`${API_URL}/api/v1/risk/customers`, () =>
          HttpResponse.json({ calculatedAt: null, items: [] }),
        ),
        http.get(`${API_URL}/api/v1/contracts`, () =>
          HttpResponse.json({ items: [] }),
        ),
        http.get(`${API_URL}/api/v1/dashboard/week`, () =>
          HttpResponse.json(DASHBOARD_WEEK),
        ),
        http.get(`${API_URL}/api/v1/dashboard/overdue-customers`, () =>
          HttpResponse.json({ customers: [], sellers: [] }),
        ),
        http.get(`${API_URL}/api/v1/contract-proposals/doc-1`, () =>
          HttpResponse.json(PALMARES_PROPOSAL),
        ),
        http.get(`${API_URL}/api/v1/documents/doc-1/file`, () =>
          HttpResponse.arrayBuffer(new Uint8Array([37, 80, 68, 70]).buffer, {
            headers: { "Content-Type": "application/pdf" },
          }),
        ),
      );
      const address = concrete(path);
      server.use(
        http.get(`${API_URL}/api/v1/approvals`, () =>
          HttpResponse.json({ items: [] }),
        ),
      );

      const { at } = await openAs(role, address);

      const allowed = roles.includes(role);
      const expected = allowed ? (screens[path] ?? NOT_AVAILABLE) : NO_ACCESS;
      // The order panel is modal: the page behind it leaves the
      // accessibility tree while it is open.
      const hidden = allowed && path === "/pedidos/:id";
      if (hidden) expect(await screen.findByRole("dialog")).toBeInTheDocument();
      expect(
        await screen.findByRole("heading", { name: expected, hidden }),
      ).toBeInTheDocument();
      expect(screen.getAllByRole("heading", { level: 1, hidden })).toHaveLength(
        1,
      );
      expect(screen.getAllByRole("main", { hidden })).toHaveLength(1);
      expect(screen.getByRole("banner", { hidden })).toBeInTheDocument();
      // S3-12: the home of finance is the approvals queue.
      expect(at()).toBe(path === "/" ? homeAt(role) : address);
    },
  );

  it.each<[Role, string, string]>([
    ["SELLER", "/painel", NO_ACCESS],
    ["SELLER", "/aprovacoes", NO_ACCESS],
  ])("%s on %s gets the way back to the home", async (role, path, title) => {
    const { at } = await openAs(role, path);
    expect(await heading(title)).toBeInTheDocument();

    await userEvent.click(
      screen.getByRole("link", { name: "Voltar para a tela inicial" }),
    );

    expect(await heading(HOME)).toBeInTheDocument();
    expect(at()).toBe("/");
  });

  it.each<[Role, string]>([
    ["SELLER", "vendedor"],
    ["SALES_MANAGER", "gerente comercial"],
    ["FINANCE", "financeiro"],
    ["ADMIN", "administrador"],
  ])("tells %s which profile it entered with", async (role, label) => {
    await openAs(role, role === "FINANCE" ? "/contratos" : "/aprovacoes");

    const page = within(screen.getByRole("main"));
    expect(await page.findByText("Acesso")).toBeInTheDocument();
    expect(
      page.getByText(
        `Ela é de outro perfil. Você entrou como ${label}. Para pedir acesso, fale com a TI.`,
      ),
    ).toBeInTheDocument();
  });

  it("shows the not-found page inside the layout only after signing in", async () => {
    open("/missing-route");
    expect(await heading("Entrar")).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: "Page not found" }),
    ).not.toBeInTheDocument();

    answer("login", issued("SELLER"));
    await submit();

    expect(await heading("Page not found")).toBeInTheDocument();
    expect(screen.getByRole("banner")).toBeInTheDocument();
  });

  it("offers the showcase in development, without a session or the layout", async () => {
    open("/design-system");

    expect(await heading("Design system")).toBeInTheDocument();
    expect(await heading("Cores")).toBeInTheDocument();
    expect(screen.queryByRole("banner")).not.toBeInTheDocument();
  });
});

// S3-17: finance reads the dashboard with the manager's numbers (PRD 4.2 and
// 10.1); the seller and the administrator stay out.
describe("dashboard access", () => {
  const DASHBOARD_PATHS = [
    "/api/v1/dashboard/week",
    "/api/v1/dashboard/overdue-customers",
  ];

  function answerDashboard() {
    const calls: string[] = [];
    server.events.on("request:start", ({ request }) => {
      const { pathname } = new URL(request.url);
      if (DASHBOARD_PATHS.includes(pathname)) calls.push(pathname);
    });
    server.use(
      http.get(`${API_URL}/api/v1/dashboard/week`, () =>
        HttpResponse.json(DASHBOARD_CURRENT_WEEK),
      ),
      http.get(`${API_URL}/api/v1/dashboard/overdue-customers`, () =>
        HttpResponse.json(OVERDUE_LIST),
      ),
    );
    return calls;
  }

  afterEach(() => {
    server.events.removeAllListeners("request:start");
  });

  it.each<Role>(["SALES_MANAGER", "FINANCE"])(
    "%s opens /painel with the week the API returns",
    async (role) => {
      answerDashboard();
      const { at } = await openAs(role, "/painel");

      expect(await heading("Painel")).toBeInTheDocument();
      expect(await screen.findByTestId("week-sales")).toHaveTextContent(
        "1.500,00",
      );
      expect(screen.queryByText(NO_ACCESS)).not.toBeInTheDocument();
      expect(at()).toBe("/painel");
    },
  );

  it.each<Role>(["SALES_MANAGER", "FINANCE"])(
    "%s opens /painel/atraso with the customers the API returns",
    async (role) => {
      answerDashboard();
      const { at } = await openAs(role, "/painel/atraso");

      expect(await heading("Clientes em atraso")).toBeInTheDocument();
      expect(
        await screen.findByText("Construções Sobral Ltda"),
      ).toBeInTheDocument();
      expect(screen.getByText("Construtora Maracatu Ltda")).toBeInTheDocument();
      expect(at()).toBe("/painel/atraso");
    },
  );

  it.each(
    (["SELLER", "ADMIN"] as const).flatMap((role) =>
      ["/painel", "/painel/atraso"].map((path) => [role, path] as const),
    ),
  )("%s on %s gets no access and no dashboard call", async (role, path) => {
    const calls = answerDashboard();
    const { at } = await openAs(role, path);

    expect(await heading(NO_ACCESS)).toBeInTheDocument();
    expect(calls).toEqual([]);
    expect(at()).toBe(path);
  });
});

describe("reload", () => {
  it.each([
    ["/contratos", "Contratos", "/contratos"],
    ["/entrar", HOME, "/"],
  ])(
    "shows neither the layout nor the form of %s before the session is restored",
    async (path, title, address) => {
      storeSession();
      let finish: () => void = () => undefined;
      const waiting = new Promise<void>((resolve) => {
        finish = resolve;
      });
      answer("refresh", async () => {
        await waiting;
        return issued("SALES_MANAGER")();
      });
      const { at } = open(path);

      expect(await screen.findByText("Abrindo o portal…")).toBeInTheDocument();
      expect(screen.queryByRole("banner")).not.toBeInTheDocument();
      expect(screen.queryByLabelText("Senha")).not.toBeInTheDocument();
      finish();

      expect(await heading(title)).toBeInTheDocument();
      expect(at()).toBe(address);
    },
  );

  it("restores once, with one protection inside the other", async () => {
    storeSession();
    const renewals = answer("refresh", issued("SALES_MANAGER"));
    open("/contratos");

    expect(await heading("Contratos")).toBeInTheDocument();
    expect(renewals).toHaveBeenCalledTimes(1);
  });

  it.each(["/pedidos", "/entrar"])(
    "asks to sign in at %s with the expired message when the renewal is refused",
    async (path) => {
      storeSession();
      answer("refresh", problem(401));
      const { at } = open(path);

      expect(await screen.findByText(EXPIRED)).toBeInTheDocument();
      expect(screen.getByLabelText("Senha")).toBeInTheDocument();
      expect(at()).toBe("/entrar");
      expect(window.sessionStorage).toHaveLength(0);
    },
  );

  it.each(["/pedidos", "/entrar"])(
    "offers to try again at %s when the service is unavailable",
    async (path) => {
      storeSession();
      answer("refresh", problem(500));
      open(path);
      const retry = await screen.findByRole("button", {
        name: "Tentar de novo",
      });
      expect(screen.queryByRole("banner")).not.toBeInTheDocument();
      expect(screen.queryByLabelText("Senha")).not.toBeInTheDocument();
      expect(window.sessionStorage).toHaveLength(1);

      answer("refresh", issued("SELLER"));
      await userEvent.click(retry);

      expect(await screen.findByRole("banner")).toBeInTheDocument();
    },
  );

  it.each(["/painel", "/entrar"])(
    "offers to sign out at %s when the service is unavailable, forgetting the page",
    async (path) => {
      storeSession();
      answer("refresh", problem(500));
      const logouts = answer("logout", problem(500));
      const { at } = open(path);

      await userEvent.click(
        await screen.findByRole("button", { name: "Sair" }),
      );

      expect(await heading("Entrar")).toBeInTheDocument();
      expect(screen.queryByText(EXPIRED)).not.toBeInTheDocument();
      expect(logouts).toHaveBeenCalledTimes(1);
      expect(window.sessionStorage).toHaveLength(0);
      answer("login", issued("SELLER"));
      await submit();
      expect(await heading(HOME)).toBeInTheDocument();
      expect(at()).toBe("/");
    },
  );
});

describe("session end", () => {
  it("shows the expired message and returns to the page after signing in", async () => {
    // Any page of the sales manager: /contratos is the contracts list (S3-03).
    const { at, expire } = await openAs("SALES_MANAGER", "/contratos");

    await expire();

    expect(await screen.findByText(EXPIRED)).toBeInTheDocument();
    expect(at()).toBe("/entrar");
    expect(screen.queryByRole("banner")).not.toBeInTheDocument();
    answer("login", issued("SALES_MANAGER", LATER));
    await submit();
    expect(await heading("Contratos")).toBeInTheDocument();
    expect(at()).toBe("/contratos");
  });

  it.each(["the sidebar", "the account"])(
    "signs out from %s, erasing everything",
    async (place) => {
      const { at, queryClient, router } = await openAs("SELLER", "/pedidos");
      queryClient.setQueryData(["orders"], ["order of the person"]);
      const bodies: unknown[] = [];
      server.use(
        http.post(`${API_URL}/api/v1/auth/logout`, async ({ request }) => {
          bodies.push(await request.json());
          return new HttpResponse(null, { status: 204 });
        }),
      );

      if (place === "the account") {
        await userEvent.click(
          screen.getByRole("button", { name: "Conta de Fictitious Person" }),
        );
      }
      const area =
        place === "the account"
          ? await screen.findByRole("dialog")
          : screen.getByRole("complementary");
      await userEvent.click(within(area).getByRole("button", { name: "Sair" }));

      expect(await heading("Entrar")).toBeInTheDocument();
      expect(bodies).toEqual([{ refreshToken: "refresh-token" }]);
      expect(window.sessionStorage).toHaveLength(0);
      expect(queryClient.getQueryCache().getAll()).toEqual([]);
      expect(screen.queryByText(EXPIRED)).not.toBeInTheDocument();
      expect(screen.queryByText("Fictitious Person")).not.toBeInTheDocument();
      expect(at()).toBe("/entrar");
      await act(() => router.navigate(-1));
      expect(await heading("Entrar")).toBeInTheDocument();
    },
  );

  it("denies the next person who has no access to the kept page", async () => {
    const { expire } = await openAs("SALES_MANAGER", "/contratos");
    await expire();

    answer("login", issued("SELLER", LATER));
    await submit();

    expect(await heading(NO_ACCESS)).toBeInTheDocument();
  });

  it("does not take the next person to the page of who signed out", async () => {
    const { at, session } = await openAs("SELLER", "/pedidos");
    answer("logout", () => new HttpResponse(null, { status: 204 }));

    await act(() => session.signOut());

    expect(await heading("Entrar")).toBeInTheDocument();
    expect(screen.queryByText(EXPIRED)).not.toBeInTheDocument();
    answer("login", issued("SELLER"));
    await submit();
    expect(await heading(HOME)).toBeInTheDocument();
    expect(at()).toBe("/");
  });
});

describe("home and reserved pages", () => {
  // S3-12: "Início" replaces the provisional home of each role.
  it.each<[Role, string]>([
    ["SELLER", "Vendedor"],
    ["SALES_MANAGER", "Gerente comercial"],
  ])("the home of %s is Início with its profile", async (role, label) => {
    // The provisional home checked the API health; Início does not.
    const healthCalls: string[] = [];
    server.events.on("request:start", ({ request }) => {
      if (request.url.includes("/health/")) healthCalls.push(request.url);
    });
    try {
      await openAs(role, "/");

      const home = within(screen.getByRole("main"));
      expect(
        await home.findByRole("heading", { level: 1, name: HOME }),
      ).toBeInTheDocument();
      expect(home.getByText(label)).toBeInTheDocument();
      expect(healthCalls).toEqual([]);
    } finally {
      server.events.removeAllListeners("request:start");
    }
  });

  it("the home of SELLER shows the customers of the portfolio at high risk", async () => {
    const calls = answerRisk(() =>
      HttpResponse.json({
        calculatedAt: "2026-12-10T06:00:00.000Z",
        items: [
          {
            customerCode: "C0001",
            customerName: "Construtora Maracatu Ltda",
            sellerCode: "V07",
            sellerName: "Vendedora Fictícia",
            segment: "Construção",
            band: "HIGH",
            reason: "Sem comprar há 95 dias",
            reasons: [{ code: "NO_PURCHASE", text: "Sem comprar há 95 dias" }],
            lastPurchaseOn: "2026-09-07",
            revenue12MonthsCents: 12_000_000,
            highSince: "2026-12-01",
            lastContactAt: null,
            lastContactBy: null,
            needsContact: true,
          },
        ],
      }),
    );
    await openAs("SELLER", "/");

    const home = within(screen.getByRole("main"));
    expect(
      await home.findByText("Construtora Maracatu Ltda"),
    ).toBeInTheDocument();
    expect(home.getAllByText("Sem comprar há 95 dias").length).toBeGreaterThan(
      0,
    );
    await waitFor(() => expect(calls).toHaveBeenCalled());
    expect(calls.mock.calls[0]?.[0].headers.get("Authorization")).toBe(
      "Bearer access-token",
    );
  });

  it.each<Role>(["SALES_MANAGER", "FINANCE", "ADMIN"])(
    "the home of %s does not ask for the portfolio at risk",
    async (role) => {
      const calls = answerRisk();
      await openAs(role, "/");

      expect(await heading(homeTitle(role))).toBeInTheDocument();
      expect(calls).not.toHaveBeenCalled();
    },
  );

  it("the home of FINANCE is the approvals queue", async () => {
    const { at } = await openAs("FINANCE", "/");

    expect(await heading(APPROVALS)).toBeInTheDocument();
    expect(at()).toBe("/aprovacoes");
  });

  // S3-09: the administrator home and its two screens.
  const answerAdminReports = () => {
    const calls = vi.fn();
    server.use(
      http.get(`${API_URL}/api/v1/admin/history-load`, () => {
        calls();
        return HttpResponse.json({ status: 404 }, { status: 404 });
      }),
      http.get(`${API_URL}/api/v1/admin/sync-runs`, () => {
        calls();
        return HttpResponse.json({
          lastSuccessAt: null,
          syncRuns: [],
          jobRuns: [],
        });
      }),
    );
    return calls;
  };

  it("the home of ADMIN is Início with what needs attention", async () => {
    answerAdminReports();
    await openAs("ADMIN", "/");

    expect(await heading("Início")).toBeInTheDocument();
    expect(await screen.findByText("Tudo em dia.")).toBeInTheDocument();
  });

  it.each([
    ["/carga-do-historico", "Carga do histórico"],
    ["/sincronizacao", "Sincronização com o ERP"],
  ])("ADMIN opens %s", async (path, title) => {
    answerAdminReports();
    await openAs("ADMIN", path);

    expect(
      await screen.findByRole("heading", { level: 1, name: title }),
    ).toBeInTheDocument();
  });

  it.each(
    (["SELLER", "SALES_MANAGER", "FINANCE"] as const).flatMap((role) =>
      ["/carga-do-historico", "/sincronizacao"].map(
        (path) => [role, path] as const,
      ),
    ),
  )("%s on %s gets no access and no admin call", async (role, path) => {
    const calls = answerAdminReports();
    await openAs(role, path);

    expect(await heading(NO_ACCESS)).toBeInTheDocument();
    expect(calls).not.toHaveBeenCalled();
  });

  // S3-06: the review is the sales manager's; nobody else reaches its routes.
  it.each<Role>(["SELLER", "FINANCE", "ADMIN"])(
    "%s on the contract review gets no access and no proposal call",
    async (role) => {
      const proposalCalls: string[] = [];
      server.events.on("request:start", ({ request }) => {
        if (request.url.includes("/api/v1/contract-proposals")) {
          proposalCalls.push(request.url);
        }
      });
      try {
        await openAs(role, "/contratos/conferir/doc-1");

        expect(await heading(NO_ACCESS)).toBeInTheDocument();
        expect(proposalCalls).toEqual([]);
      } finally {
        server.events.removeAllListeners("request:start");
      }
    },
  );

  // S3-03: the contracts list replaces the provisional page.
  it("/contratos is the contracts list", async () => {
    server.use(
      http.get(`${API_URL}/api/v1/contracts`, () =>
        HttpResponse.json({ items: [] }),
      ),
    );
    await openAs("SALES_MANAGER", "/contratos");

    expect(
      await screen.findByText("Nenhum contrato salvo"),
    ).toBeInTheDocument();
    expect(screen.queryByText(`${NOT_AVAILABLE}.`)).not.toBeInTheDocument();
  });
});

describe("blocked orders summary", () => {
  const title = "Pedidos bloqueados por crédito";
  const errorMessage = "Não foi possível carregar agora";
  const retryLabel = "Tentar de novo";
  const summary = {
    count: 4,
    totalCents: 6_130_000,
    bySeller: [
      { sellerName: "Patrícia", count: 2, totalCents: 4_100_000 },
      { sellerName: "Carlos", count: 2, totalCents: 2_030_000 },
    ],
    generatedAt: "2026-12-02T12:00:00.000Z",
  };
  const updatedSummary = {
    count: 3,
    totalCents: 2_900_000,
    bySeller: [
      { sellerName: "Carlos", count: 2, totalCents: 1_900_000 },
      { sellerName: "Dora", count: 1, totalCents: 1_000_000 },
    ],
    generatedAt: "2026-12-02T12:01:00.000Z",
  };

  it("requests the summary with the sales manager session", async () => {
    const calls = answerBlockedSummary(() => HttpResponse.json(summary));

    await openAs("SALES_MANAGER", "/");

    await waitFor(() => expect(calls).toHaveBeenCalledTimes(1));
    const request = calls.mock.calls[0]?.[0];
    expect(request?.method).toBe("GET");
    expect(request?.headers.get("Authorization")).toBe("Bearer access-token");
    expect(await heading(title)).toBeInTheDocument();
  });

  it.each(["SELLER", "FINANCE"] as const)(
    "neither shows nor requests the summary for %s",
    async (role) => {
      const calls = answerBlockedSummary();
      await openAs(role, "/");

      expect(await heading(homeTitle(role))).toBeInTheDocument();
      expect(
        screen.queryByRole("heading", { name: title }),
      ).not.toBeInTheDocument();
      expect(calls).not.toHaveBeenCalled();
    },
  );

  it("shows the overall totals and read-only seller rows in API order", async () => {
    answerBlockedSummary(() => HttpResponse.json(summary));
    const { at } = await openAs("SALES_MANAGER", "/");
    const user = userEvent.setup();

    expect(await screen.findByText("R$ 61.300,00")).toBeInTheDocument();
    const card = within(screen.getByRole("region", { name: title }));
    expect(card.getByText("4")).toBeInTheDocument();

    const table = within(card.getByRole("table"));
    const rows = table.getAllByRole("row").slice(1);
    expect(
      rows.map((row) => within(row).getByRole("rowheader").textContent),
    ).toEqual(["Patrícia", "Carlos"]);
    for (const [seller, amount] of [
      ["Patrícia", "R$ 41.000,00"],
      ["Carlos", "R$ 20.300,00"],
    ]) {
      const row = within(table.getByRole("row", { name: new RegExp(seller) }));
      expect(row.getByRole("cell", { name: "2" })).toBeInTheDocument();
      expect(row.getByRole("cell", { name: amount })).toHaveClass("text-right");
    }
    for (const row of rows) {
      expect(row).not.toHaveAttribute("tabindex");
      expect(
        row.querySelector("button, a, [tabindex], input, select, textarea"),
      ).toBeNull();
    }

    await user.click(table.getByRole("rowheader", { name: "Patrícia" }));
    expect(at()).toBe("/");
  });

  it("keeps identical seller entries on separate rows in the received tie order", async () => {
    const seller = { sellerName: "Ana", count: 1, totalCents: 100_000 };
    answerBlockedSummary(() =>
      HttpResponse.json({
        ...summary,
        count: 3,
        totalCents: 300_000,
        bySeller: [{ ...seller, sellerName: "Zélia" }, seller, seller],
      }),
    );
    await openAs("SALES_MANAGER", "/");

    const table = within(await screen.findByRole("table"));
    expect(
      table.getAllByRole("rowheader").map((row) => row.textContent),
    ).toEqual(["Zélia", "Ana", "Ana"]);
    expect(table.getAllByRole("cell", { name: "R$ 1.000,00" })).toHaveLength(3);
  });

  it("shows skeleton rows while the first response is pending", async () => {
    const pending = Promise.withResolvers<Response>();
    answerBlockedSummary(() => pending.promise);

    try {
      await openAs("SALES_MANAGER", "/");
      const table = await screen.findByRole("table");
      expect(table).toHaveAttribute("aria-busy", "true");
      expect(
        table.querySelector('tbody [aria-hidden="true"]'),
      ).toBeInTheDocument();
    } finally {
      pending.resolve(HttpResponse.json(summary));
    }
    expect(await screen.findByText("R$ 61.300,00")).toBeInTheDocument();
  });

  it("shows the empty state when there are no blocked orders", async () => {
    await openAs("SALES_MANAGER", "/");

    expect(
      await screen.findByText("Nenhum pedido bloqueado por crédito"),
    ).toBeInTheDocument();
  });

  it("keeps the home available after 503 and recovers on manual retry", async () => {
    let unavailable = true;
    const calls = answerBlockedSummary(() =>
      unavailable ? problem(503)() : HttpResponse.json(summary),
    );
    const { at } = await openAs("SALES_MANAGER", "/");
    const user = userEvent.setup();

    expect(await screen.findByText(errorMessage)).toBeInTheDocument();
    expect(await heading(HOME)).toBeInTheDocument();
    expect(at()).toBe("/");
    expect(calls).toHaveBeenCalledTimes(1);

    unavailable = false;
    await user.click(screen.getByRole("button", { name: retryLabel }));
    expect(await screen.findByText("R$ 61.300,00")).toBeInTheDocument();
    expect(calls).toHaveBeenCalledTimes(2);
    expect(screen.queryByText(errorMessage)).not.toBeInTheDocument();
  });

  it.each([
    { field: "fractional cents", response: { ...summary, totalCents: 1.5 } },
    {
      field: "a missing seller name",
      response: { ...summary, bySeller: [{ count: 1, totalCents: 100 }] },
    },
    {
      field: "a timestamp without the UTC Z suffix",
      response: { ...summary, generatedAt: "2026-12-02T12:00:00.000+00:00" },
    },
  ])(
    "shows a local error for $field in a successful response",
    async ({ response }) => {
      answerBlockedSummary(() => HttpResponse.json(response));
      await openAs("SALES_MANAGER", "/");

      expect(await screen.findByText(errorMessage)).toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: retryLabel }),
      ).toBeInTheDocument();
      expect(await heading(HOME)).toBeInTheDocument();
    },
  );

  it.each([
    {
      action: "reopening the home",
      returnToHome: async (router: ReturnType<typeof open>["router"]) => {
        await act(() => router.navigate("/sem-acesso"));
        expect(await heading(NO_ACCESS)).toBeInTheDocument();
        await act(() => router.navigate("/"));
      },
    },
    {
      action: "returning to the tab",
      returnToHome: returnToPortalTab,
    },
  ])(
    "shows changed data after $action with a recent result",
    async ({ returnToHome }) => {
      let response = summary;
      const calls = answerBlockedSummary(() => HttpResponse.json(response));
      const { router } = await openAs("SALES_MANAGER", "/");

      expect(await screen.findByText("R$ 61.300,00")).toBeInTheDocument();
      expect(calls).toHaveBeenCalledTimes(1);

      response = updatedSummary;
      await returnToHome(router);

      expect(await screen.findByText("R$ 29.000,00")).toBeInTheDocument();
      expect(screen.queryByText("R$ 61.300,00")).not.toBeInTheDocument();
      const table = within(screen.getByRole("table"));
      expect(
        table.queryByRole("rowheader", { name: "Patrícia" }),
      ).not.toBeInTheDocument();
      expect(
        table.getByRole("rowheader", { name: "Carlos" }),
      ).toBeInTheDocument();
      expect(
        table.getByRole("rowheader", { name: "Dora" }),
      ).toBeInTheDocument();
      expect(calls).toHaveBeenCalledTimes(2);
    },
  );
});

describe("blocked orders pagination", () => {
  const title = "Pedidos bloqueados por crédito";
  const nextPage = { name: "Próxima página" };
  const previousPage = { name: "Página anterior" };

  function sellerSummary(sellerCount: number, namePrefix = "Vendedor") {
    return {
      count: sellerCount * 2,
      totalCents: sellerCount * 100_000,
      bySeller: Array.from({ length: sellerCount }, (_, index) => ({
        sellerName: `${namePrefix} ${String(sellerCount - index).padStart(3, "0")}`,
        count: 2,
        totalCents: 100_000,
      })),
      generatedAt: "2026-12-02T12:00:00.000Z",
    };
  }

  function visibleSellers(card: ReturnType<typeof within>) {
    return within(card.getByRole("table"))
      .getAllByRole("rowheader")
      .map((row) => row.textContent);
  }

  it("shows exactly 50 sellers without pagination controls", async () => {
    const summary = sellerSummary(50);
    answerBlockedSummary(() => HttpResponse.json(summary));
    await openAs("SALES_MANAGER", "/");

    const card = within(await screen.findByRole("region", { name: title }));
    expect(await card.findByText("R$ 50.000,00")).toBeInTheDocument();
    expect(visibleSellers(card)).toEqual(
      summary.bySeller.map(({ sellerName }) => sellerName),
    );
    expect(card.queryByRole("button", previousPage)).not.toBeInTheDocument();
    expect(card.queryByRole("button", nextPage)).not.toBeInTheDocument();
  });

  it("shows all 101 sellers in API order across three local pages with the same totals", async () => {
    const summary = sellerSummary(101);
    const sellerNames = summary.bySeller.map(({ sellerName }) => sellerName);
    const calls = answerBlockedSummary(() => HttpResponse.json(summary));
    await openAs("SALES_MANAGER", "/");

    const user = userEvent.setup();
    const card = within(await screen.findByRole("region", { name: title }));
    expect(await card.findByText("R$ 101.000,00")).toBeInTheDocument();

    function expectPage(from: number, to: number) {
      expect(visibleSellers(card)).toEqual(sellerNames.slice(from, to));
      expect(card.getByText("202")).toBeInTheDocument();
      expect(card.getByText("R$ 101.000,00")).toBeInTheDocument();
      expect(calls).toHaveBeenCalledTimes(1);
    }

    expectPage(0, 50);
    await user.click(card.getByRole("button", nextPage));
    expectPage(50, 100);
    await user.click(card.getByRole("button", nextPage));
    expectPage(100, 101);
    await user.click(card.getByRole("button", nextPage));
    expectPage(100, 101);
    await user.click(card.getByRole("button", previousPage));
    expectPage(50, 100);
    await user.click(card.getByRole("button", previousPage));
    expectPage(0, 50);
    await user.click(card.getByRole("button", previousPage));
    expectPage(0, 50);
  });

  it("returns to a single page when a refresh reduces the number of sellers", async () => {
    let summary = sellerSummary(51);
    const calls = answerBlockedSummary(() => HttpResponse.json(summary));
    await openAs("SALES_MANAGER", "/");

    const user = userEvent.setup();
    const card = within(await screen.findByRole("region", { name: title }));
    expect(await card.findByText("R$ 51.000,00")).toBeInTheDocument();
    await user.click(card.getByRole("button", nextPage));
    expect(visibleSellers(card)).toEqual(["Vendedor 001"]);
    expect(calls).toHaveBeenCalledTimes(1);

    summary = sellerSummary(25, "Atualizado");
    await returnToPortalTab();

    expect(await card.findByText("R$ 25.000,00")).toBeInTheDocument();
    expect(card.getByText("50")).toBeInTheDocument();
    expect(visibleSellers(card)).toEqual(
      summary.bySeller.map(({ sellerName }) => sellerName),
    );
    expect(card.queryByRole("button", previousPage)).not.toBeInTheDocument();
    expect(card.queryByRole("button", nextPage)).not.toBeInTheDocument();
    expect(calls).toHaveBeenCalledTimes(2);
  });
});
