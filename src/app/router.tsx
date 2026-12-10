import type { ReactNode } from "react";
import { createBrowserRouter } from "react-router-dom";
import type { RouteObject } from "react-router-dom";

import type { Session } from "@/features/auth/session/session";

import type { ApiClient } from "@/shared/lib/api/create-client";

import { apiClient, searchMemory, session } from "./api-client";
import { RequireRole } from "./require-role";
import { createSearchMemory } from "./search-memory";
import type { SearchMemory } from "./search-memory";
import {
  CHANGE_PASSWORD_PATH,
  EVERY_ROLE,
  HOME_PATH,
  routeAccess,
  SIGN_IN_PATH,
} from "./route-access";
import type { RouteAccess } from "./route-access";
import { AppLayout } from "./routes/app-layout";
import { ApprovalsPage } from "./routes/approvals-page";
import { AuditPage } from "./routes/audit-page";
import { ChangePasswordPage } from "./routes/change-password-page";
import { ContractReviewPage } from "./routes/contract-review-page";
import { ContractsPage } from "./routes/contracts-page";
import { CustomerProfilePage } from "./routes/customer-profile-page";
import { CustomersAtRiskPage } from "./routes/customers-at-risk-page";
import { MyOrdersPage } from "./routes/my-orders-page";
import { NewOrderPage } from "./routes/new-order-page";
import { OrderEditPage } from "./routes/order-edit-page";
import { CustomersPage } from "./routes/customers-page";
import { DashboardPage } from "./routes/dashboard-page";
import { ErpSyncPage } from "./routes/erp-sync-page";
import { HistoryLoadPage } from "./routes/history-load-page";
import { LoginPage } from "./routes/login-page";
import { NoAccessPage } from "./routes/no-access-page";
import { NotAvailablePage } from "./routes/not-available-page";
import { NotFoundPage } from "./routes/not-found-page";
import { OverdueCustomersPage } from "./routes/overdue-customers-page";
import { RouteErrorPage } from "./routes/route-error-page";
import { RoleHomePage } from "./routes/role-home-page";
import { SessionRestoreFailed } from "./routes/session-restore-failed";
import { SessionRestoring } from "./routes/session-restoring";
import { TriagePage } from "./routes/triage-page";
import { UsersPage } from "./routes/users-page";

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

type PortalServices = {
  session: Session;
  apiClient: ApiClient;
  searchMemory?: SearchMemory;
};

export function createRoutes({
  session,
  apiClient,
  searchMemory = createSearchMemory(),
}: PortalServices): RouteObject[] {
  // The screen of each route of the map that is ready.
  const screens: Record<string, ReactNode> = {
    [HOME_PATH]: <RoleHomePage apiClient={apiClient} />,
    "/sem-acesso": <NoAccessPage />,
    "/painel": <DashboardPage apiClient={apiClient} />,
    "/painel/atraso": <OverdueCustomersPage apiClient={apiClient} />,
    "/contratos": <ContractsPage apiClient={apiClient} />,
    "/contratos/conferir/:documentId": (
      <ContractReviewPage apiClient={apiClient} />
    ),
    "/clientes": (
      <CustomersPage apiClient={apiClient} searchMemory={searchMemory} />
    ),
    "/clientes/:code": <CustomerProfilePage apiClient={apiClient} />,
    "/clientes-em-risco": <CustomersAtRiskPage apiClient={apiClient} />,
    "/pedidos/novo": <NewOrderPage apiClient={apiClient} />,
    "/pedidos/:id/editar": <OrderEditPage apiClient={apiClient} />,
    "/pedidos": <MyOrdersPage apiClient={apiClient} />,
    "/pedidos/:id": <MyOrdersPage apiClient={apiClient} />,
    "/triagem": <TriagePage apiClient={apiClient} />,
    "/aprovacoes": <ApprovalsPage apiClient={apiClient} />,
    "/usuarios": <UsersPage apiClient={apiClient} />,
    "/auditoria": <AuditPage apiClient={apiClient} />,
    [CHANGE_PASSWORD_PATH]: (
      <ChangePasswordPage
        apiClient={apiClient}
        refreshUser={() => session.refreshUser()}
      />
    ),
    "/carga-do-historico": <HistoryLoadPage apiClient={apiClient} />,
    "/sincronizacao": <ErpSyncPage apiClient={apiClient} />,
  };
  const signOut = () => void session.signOut();

  const protect = (
    route: Pick<RouteAccess, "roles" | "ready">,
    page: ReactNode,
  ) => (
    <RequireRole
      session={session}
      route={route}
      restoring={<SessionRestoring />}
      restoreFailed={(retry) => (
        <SessionRestoreFailed onRetry={retry} onSignOut={signOut} />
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
      element: protect(
        { roles: EVERY_ROLE, ready: true },
        <AppLayout apiClient={apiClient} onSignOut={signOut} />,
      ),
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

export const router = createBrowserRouter(
  createRoutes({ session, apiClient, searchMemory }),
);
