import type { ReactNode } from "react";
import { createBrowserRouter } from "react-router-dom";
import type { RouteObject } from "react-router-dom";

import type { Session } from "@/features/auth/session/session";

import { session } from "./api-client";
import { RequireRole } from "./require-role";
import { EVERY_ROLE, routeAccess, SIGN_IN_PATH } from "./route-access";
import type { RouteAccess } from "./route-access";
import { AppLayout } from "./routes/app-layout";
import { HomePage } from "./routes/home-page";
import { LoginPage } from "./routes/login-page";
import { NoAccessPage } from "./routes/no-access-page";
import { NotAvailablePage } from "./routes/not-available-page";
import { NotFoundPage } from "./routes/not-found-page";
import { RouteErrorPage } from "./routes/route-error-page";
import { SessionRestoreFailed } from "./routes/session-restore-failed";
import { SessionRestoring } from "./routes/session-restoring";

const developmentRoutes: RouteObject[] = import.meta.env.DEV
  ? [
      {
        path: "/design-system",
        lazy: async () => {
          const { DesignSystemPage } =
            await import("./routes/design-system-page");

          return { Component: DesignSystemPage };
        },
        HydrateFallback: () => null,
      },
    ]
  : [];

// The screen of each route of the map that is ready.
const screens: Record<string, ReactNode> = {
  "/": <HomePage />,
  "/sem-acesso": <NoAccessPage />,
};

export function createRoutes(session: Session): RouteObject[] {
  const protect = (
    route: Pick<RouteAccess, "roles" | "ready">,
    page: ReactNode,
  ) => (
    <RequireRole
      session={session}
      route={route}
      restoring={<SessionRestoring />}
      restoreFailed={(retry) => (
        <SessionRestoreFailed
          onRetry={retry}
          onSignOut={() => void session.signOut()}
        />
      )}
      noAccess={<NoAccessPage />}
      notAvailable={<NotAvailablePage />}
    >
      {page}
    </RequireRole>
  );

  return [
    ...developmentRoutes,
    {
      path: SIGN_IN_PATH,
      element: <LoginPage session={session} />,
      errorElement: <RouteErrorPage />,
    },
    {
      // The layout itself is only for people with a session.
      element: protect({ roles: EVERY_ROLE, ready: true }, <AppLayout />),
      errorElement: <RouteErrorPage />,
      children: [
        ...routeAccess.map((route) => ({
          path: route.path,
          element: protect(route, screens[route.path]),
        })),
        { path: "*", element: <NotFoundPage /> },
      ],
    },
  ];
}

export const router = createBrowserRouter(createRoutes(session));
