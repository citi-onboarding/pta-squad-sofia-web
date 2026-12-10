import { act, render, screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { beforeEach, describe, expect, it } from "vitest";

import { createQueryClient } from "@/shared/lib/query/create-query-client";
import { server } from "@/shared/testing/msw/server";

import { createPortalSession } from "./portal-session";
import { RequireRole } from "./require-role";
import { EVERY_ROLE, routeAccess } from "./route-access";
import type { RouteAccess } from "./route-access";

// Spec: access — "Mandatory password change": a person with a pending change
// reaches no screen but "Trocar senha".
const API_URL = "http://localhost:3001";

function simulateSignIn(mustChangePassword: boolean, role = "SELLER") {
  server.use(
    http.post(`${API_URL}/api/v1/auth/login`, () =>
      HttpResponse.json({
        accessToken: "access-token",
        accessTokenExpiresAt: "2026-12-01T12:15:00.000Z",
        refreshToken: "refresh-token",
        refreshTokenExpiresAt: "2026-12-08T12:00:00.000Z",
        user: {
          id: "00000000-0000-4000-8000-000000000001",
          name: "Fictitious Person",
          email: "person@example.com",
          role,
          mustChangePassword,
        },
      }),
    ),
  );
}

async function show(entry: string) {
  const { session } = createPortalSession({
    baseUrl: API_URL,
    queryClient: createQueryClient(),
    storage: window.sessionStorage,
    now: () => new Date("2026-12-01T12:00:00.000Z"),
    digest: undefined,
  });
  const guard = (route: Pick<RouteAccess, "roles" | "ready">, text: string) => (
    <RequireRole
      session={session}
      route={route}
      restoring={<p>Restoring</p>}
      restoreFailed={() => <p>Restore failed</p>}
      noAccess={<p>No access page</p>}
      notAvailable={<p>Not available page</p>}
    >
      <p>{text}</p>
    </RequireRole>
  );
  const router = createMemoryRouter(
    [
      ...routeAccess.map((route) => ({
        path: route.path,
        element: guard({ ...route, ready: true }, `Screen of ${route.path}`),
      })),
      {
        path: "*",
        element: guard({ roles: EVERY_ROLE, ready: true }, "Not found page"),
      },
    ],
    { initialEntries: [entry] },
  );
  await act(() =>
    session.signIn({ email: "person@example.com", password: "x" }),
  );
  render(<RouterProvider router={router} />);
  return router;
}

beforeEach(() => window.sessionStorage.clear());

describe("pending password change", () => {
  it.each(["/", "/pedidos", "/clientes/C0001", "/usuarios", "/missing"])(
    "sends the person from %s to /trocar-senha",
    async (path) => {
      simulateSignIn(true);

      const router = await show(path);

      expect(router.state.location.pathname).toBe("/trocar-senha");
      expect(screen.getByText("Screen of /trocar-senha")).toBeInTheDocument();
    },
  );

  it("does not tell a person with a pending change that they have no access", async () => {
    simulateSignIn(true);

    await show("/usuarios");

    expect(screen.queryByText("No access page")).not.toBeInTheDocument();
  });

  it("leaves the screens open when the account has no pending change", async () => {
    simulateSignIn(false);

    const router = await show("/pedidos");

    expect(router.state.location.pathname).toBe("/pedidos");
    expect(screen.getByText("Screen of /pedidos")).toBeInTheDocument();
  });

  it("opens /trocar-senha to a person with no pending change", async () => {
    simulateSignIn(false);

    await show("/trocar-senha");

    expect(screen.getByText("Screen of /trocar-senha")).toBeInTheDocument();
  });
});
