import { act, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { StrictMode, useState } from "react";
import {
  createMemoryRouter,
  RouterProvider,
  useLocation,
} from "react-router-dom";
import { beforeEach, describe, expect, it } from "vitest";

import { createQueryClient } from "@/shared/lib/query/create-query-client";
import { server } from "@/shared/testing/msw/server";

import { createPortalSession } from "./portal-session";
import { RequireRole } from "./require-role";
import { EVERY_ROLE, routeAccess } from "./route-access";
import type { RouteAccess } from "./route-access";
import { useSessionUser } from "./session-user";

const API_URL = "http://localhost:3001";
const EXPIRED = {
  signIn: "2026-12-01T12:15:00.000Z",
  renewal: "2026-12-01T20:00:00.000Z",
};
type Role = (typeof EVERY_ROLE)[number];

function issued(role: Role, accessTokenExpiresAt: string) {
  return {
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
  };
}

function simulateApi(role: Role) {
  const calls = { refresh: 0 };
  server.use(
    http.post(`${API_URL}/api/v1/auth/login`, () =>
      HttpResponse.json(issued(role, EXPIRED.signIn)),
    ),
    http.post(`${API_URL}/api/v1/auth/refresh`, () => {
      calls.refresh += 1;
      return HttpResponse.json(issued(role, EXPIRED.renewal));
    }),
    http.post(
      `${API_URL}/api/v1/auth/logout`,
      () => new HttpResponse(null, { status: 204 }),
    ),
  );
  return calls;
}

function answerRenewal(respond: () => Response | Promise<Response>) {
  server.use(http.post(`${API_URL}/api/v1/auth/refresh`, () => respond()));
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

function SignInProbe() {
  const { search, state } = useLocation() as {
    search: string;
    state: unknown;
  };
  return (
    <>
      <p>Sign-in page</p>
      <output>{JSON.stringify({ search, state })}</output>
    </>
  );
}

let mounts = 0;

function PageProbe({ text }: { text: string }) {
  const { name, role } = useSessionUser();
  const [mount] = useState(() => (mounts += 1));
  return (
    <>
      <p>{text}</p>
      <p>{`${name}, ${role}, mount ${mount}`}</p>
    </>
  );
}

// What the sign-in page received, and the whole address it was given.
function signInState() {
  return JSON.parse(screen.getByRole("status").textContent) as unknown;
}

function setUp({
  routes = routeAccess.map((route) => ({ ...route, ready: true })),
  entries,
}: {
  routes?: RouteAccess[];
  entries: string[];
}) {
  let current = new Date("2026-12-01T12:00:00.000Z");
  const { session } = createPortalSession({
    baseUrl: API_URL,
    queryClient: createQueryClient(),
    storage: window.sessionStorage,
    now: () => current,
    digest: undefined,
  });
  const guard = (route: Pick<RouteAccess, "roles" | "ready">, text: string) => (
    <RequireRole
      session={session}
      route={route}
      restoring={<p>Restoring</p>}
      restoreFailed={(retry) => <button onClick={retry}>Try again</button>}
      noAccess={<p>No access page</p>}
      notAvailable={<p>Not available page</p>}
    >
      <PageProbe text={text} />
    </RequireRole>
  );
  const router = createMemoryRouter(
    [
      { path: "/entrar", element: <SignInProbe /> },
      ...routes.map((route) => ({
        path: route.path,
        element: guard(route, `Screen of ${route.path}`),
      })),
      {
        path: "*",
        element: guard({ roles: EVERY_ROLE, ready: true }, "Not found page"),
      },
    ],
    { initialEntries: entries },
  );
  return {
    router,
    session,
    async signIn() {
      await act(() =>
        session.signIn({ email: "person@example.com", password: "x" }),
      );
    },
    show: () => render(<RouterProvider router={router} />),
    expire() {
      current = new Date(EXPIRED.signIn);
    },
  };
}

const concrete = (path: string) =>
  path.replace(":code", "C0001").replace(":id", "42");

const COMBINATIONS = routeAccess.flatMap((route) =>
  EVERY_ROLE.map(
    (role) =>
      [role, route.path, route.roles.includes(role) ? "shown" : "denied"] as [
        Role,
        string,
        "shown" | "denied",
      ],
  ),
);

beforeEach(() => {
  window.sessionStorage.clear();
  mounts = 0;
});

describe("route protection", () => {
  it.each(COMBINATIONS)(
    "%s on %s is %s at the same address",
    async (role, path, expected) => {
      simulateApi(role);
      const { router, show, signIn } = setUp({ entries: [concrete(path)] });
      await signIn();

      show();

      expect(
        screen.getByText(
          expected === "shown" ? `Screen of ${path}` : "No access page",
        ),
      ).toBeInTheDocument();
      expect(
        screen.queryByText(
          expected === "shown" ? "No access page" : `Screen of ${path}`,
        ),
      ).not.toBeInTheDocument();
      expect(router.state.location.pathname).toBe(concrete(path));
    },
  );

  it.each(routeAccess.map((route) => route.path))(
    "sends a person without a session from %s to sign-in, keeping the page",
    (path) => {
      const { router, show } = setUp({ entries: [concrete(path)] });

      show();

      expect(screen.getByText("Sign-in page")).toBeInTheDocument();
      expect(router.state.location.pathname).toBe("/entrar");
      // The page does not stay behind sign-in in the history.
      expect(router.state.historyAction).toBe("REPLACE");
      expect(signInState()).toEqual({
        search: "",
        state: { from: concrete(path) },
      });
    },
  );

  it("keeps the search and the hash of the requested page", () => {
    const { show } = setUp({ entries: ["/pedidos?status=aberto#lista"] });

    show();

    expect(signInState()).toEqual({
      search: "",
      state: { from: "/pedidos?status=aberto#lista" },
    });
  });

  it("sends an unknown address without a session to sign-in", () => {
    const { show } = setUp({ entries: ["/missing"] });

    show();

    expect(signInState()).toEqual({ search: "", state: { from: "/missing" } });
  });

  it("shows the not-found page to a signed-in person", async () => {
    simulateApi("ADMIN");
    const { show, signIn } = setUp({ entries: ["/missing"] });
    await signIn();

    show();

    expect(screen.getByText("Not found page")).toBeInTheDocument();
  });

  it("tells an allowed role that the screen is not available yet", async () => {
    simulateApi("SELLER");
    const { show, signIn } = setUp({
      routes: routeAccess.map((route) => ({ ...route, ready: false })),
      entries: ["/pedidos"],
    });
    await signIn();

    show();

    expect(screen.getByText("Not available page")).toBeInTheDocument();
    expect(screen.queryByText("Screen of /pedidos")).not.toBeInTheDocument();
  });

  it("denies before telling that the screen is not available", async () => {
    simulateApi("FINANCE");
    const { show, signIn } = setUp({
      routes: routeAccess.map((route) => ({ ...route, ready: false })),
      entries: ["/pedidos/novo"],
    });
    await signIn();

    show();

    expect(screen.getByText("No access page")).toBeInTheDocument();
    expect(screen.queryByText("Not available page")).not.toBeInTheDocument();
  });

  it("denies as soon as a renewal answers another role", async () => {
    simulateApi("SALES_MANAGER");
    const { expire, session, show, signIn } = setUp({ entries: ["/painel"] });
    await signIn();
    show();
    expect(screen.getByText("Screen of /painel")).toBeInTheDocument();

    answerRenewal(() => HttpResponse.json(issued("SELLER", EXPIRED.renewal)));
    expire();
    await act(async () => {
      await session.getAuthHeaders();
    });

    expect(screen.getByText("No access page")).toBeInTheDocument();
  });
});

describe("signed-in person", () => {
  it.each([
    ["SALES_MANAGER", "SELLER", "starts again", 2],
    ["SELLER", "SELLER", "stays as it was", 1],
  ] as const)(
    "reaches the page, which after %s becomes %s %s",
    async (before, after, _result, mount) => {
      simulateApi(before);
      const { expire, session, show, signIn } = setUp({
        entries: ["/clientes"],
      });
      await signIn();
      show();
      expect(
        screen.getByText(`Fictitious Person, ${before}, mount 1`),
      ).toBeInTheDocument();

      answerRenewal(() => HttpResponse.json(issued(after, EXPIRED.renewal)));
      expire();
      await act(async () => {
        await session.getAuthHeaders();
      });

      expect(
        screen.getByText(`Fictitious Person, ${after}, mount ${mount}`),
      ).toBeInTheDocument();
    },
  );
});

describe("reload", () => {
  it("shows neither the page nor sign-in until the session is restored", async () => {
    storeSession();
    simulateApi("SELLER");
    const { router, show } = setUp({ entries: ["/clientes"] });

    show();

    expect(screen.getByText("Restoring")).toBeInTheDocument();
    expect(screen.queryByText("Screen of /clientes")).not.toBeInTheDocument();
    expect(screen.queryByText("Sign-in page")).not.toBeInTheDocument();
    expect(await screen.findByText("Screen of /clientes")).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/clientes");
  });

  it("restores once, even when React mounts twice", async () => {
    storeSession();
    const calls = simulateApi("SELLER");
    const { router } = setUp({ entries: ["/clientes"] });

    render(
      <StrictMode>
        <RouterProvider router={router} />
      </StrictMode>,
    );

    expect(await screen.findByText("Screen of /clientes")).toBeInTheDocument();
    expect(calls.refresh).toBe(1);
  });

  it("goes to sign-in with the expired reason when the renewal is refused", async () => {
    storeSession();
    answerRenewal(() => HttpResponse.json({ status: 401 }, { status: 401 }));
    const { show } = setUp({ entries: ["/clientes"] });

    show();

    expect(await screen.findByText("Sign-in page")).toBeInTheDocument();
    expect(signInState()).toEqual({
      search: "",
      state: { from: "/clientes", reason: "expired" },
    });
  });

  it("offers to try again when the session cannot be restored, and recovers", async () => {
    storeSession();
    answerRenewal(() => HttpResponse.json({ status: 500 }, { status: 500 }));
    const { show } = setUp({ entries: ["/clientes"] });
    show();
    const retry = await screen.findByRole("button", { name: "Try again" });
    expect(screen.queryByText("Sign-in page")).not.toBeInTheDocument();

    simulateApi("SELLER");
    await userEvent.click(retry);

    expect(await screen.findByText("Screen of /clientes")).toBeInTheDocument();
  });

  it("does not try again by itself", async () => {
    storeSession();
    let calls = 0;
    // A second attempt would stay unanswered, and the button would be gone.
    answerRenewal(() => {
      calls += 1;
      return calls === 1
        ? HttpResponse.json({ status: 500 }, { status: 500 })
        : new Promise<Response>(() => undefined);
    });
    const { session, show } = setUp({ entries: ["/clientes"] });

    show();

    expect(
      await screen.findByRole("button", { name: "Try again" }),
    ).toBeInTheDocument();
    expect(session.getSnapshot()).toEqual({ status: "restore-failed" });
    expect(calls).toBe(1);
  });
});

describe("session end", () => {
  it("goes to sign-in with the page and the expired reason", async () => {
    simulateApi("SELLER");
    const { expire, router, session, show, signIn } = setUp({
      entries: ["/clientes/C0001"],
    });
    await signIn();
    show();
    answerRenewal(() => HttpResponse.json({ status: 401 }, { status: 401 }));
    expire();

    await act(async () => {
      await session.getAuthHeaders().catch(() => undefined);
    });

    await waitFor(() => expect(router.state.location.pathname).toBe("/entrar"));
    expect(signInState()).toEqual({
      search: "",
      state: { from: "/clientes/C0001", reason: "expired" },
    });
  });

  it("goes to sign-in on sign-out without the reason or the page", async () => {
    simulateApi("SELLER");
    const { session, show, signIn } = setUp({ entries: ["/clientes"] });
    await signIn();
    show();

    await act(() => session.signOut());

    expect(await screen.findByText("Sign-in page")).toBeInTheDocument();
    expect(signInState()).toEqual({ search: "", state: null });
  });

  it("does not keep the page when signing out after a failed restore", async () => {
    storeSession();
    simulateApi("SELLER");
    answerRenewal(() => HttpResponse.json({ status: 500 }, { status: 500 }));
    const { session, show } = setUp({ entries: ["/clientes"] });
    show();
    await screen.findByRole("button", { name: "Try again" });

    await act(() => session.signOut());

    expect(await screen.findByText("Sign-in page")).toBeInTheDocument();
    expect(signInState()).toEqual({ search: "", state: null });
  });

  it("does not reopen the page with the back button after sign-out", async () => {
    simulateApi("SELLER");
    const { router, session, show, signIn } = setUp({
      entries: ["/pedidos", "/clientes"],
    });
    await signIn();
    show();
    await act(() => session.signOut());

    await act(() => router.navigate(-1));

    expect(await screen.findByText("Sign-in page")).toBeInTheDocument();
    expect(screen.queryByText(/^Screen of/)).not.toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/entrar");
  });
});
