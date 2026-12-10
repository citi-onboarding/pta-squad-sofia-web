import { useEffect, useState, useSyncExternalStore } from "react";
import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";

import type { Session } from "@/features/auth/session/session";

import { CHANGE_PASSWORD_PATH, SIGN_IN_PATH } from "./route-access";
import type { RouteAccess } from "./route-access";
import { SessionUserContext } from "./session-user";

type RequireRoleProps = {
  session: Session;
  route: Pick<RouteAccess, "roles" | "ready">;
  restoring: ReactNode;
  restoreFailed: (retry: () => void) => ReactNode;
  noAccess: ReactNode;
  notAvailable: ReactNode;
  children: ReactNode;
};

// Shows the page only to a session whose role may open it. The API checks every
// call again: this is never the only barrier.
export function RequireRole({
  session,
  route,
  restoring,
  restoreFailed,
  noAccess,
  notAvailable,
  children,
}: RequireRoleProps) {
  const { pathname, search, hash } = useLocation();
  const snapshot = useSyncExternalStore(session.subscribe, session.getSnapshot);
  const { status } = snapshot;

  // Tells who signed out here from who arrived without a session.
  const [hadSession, setHadSession] = useState(false);
  if (status !== "signed-out" && !hadSession) setHadSession(true);

  useEffect(() => {
    if (status === "restoring") void session.restore();
  }, [session, status]);

  switch (snapshot.status) {
    case "restoring":
      return restoring;

    case "restore-failed":
      return restoreFailed(() => void session.restore());

    case "signed-out": {
      const { reason } = snapshot;
      // After signing out, the next person must not be taken to this page.
      const keepsPage = reason === "expired" || !hadSession;
      const from = `${pathname}${search}${hash}`;
      return (
        <Navigate
          to={SIGN_IN_PATH}
          replace
          state={keepsPage ? { from, ...(reason && { reason }) } : null}
        />
      );
    }

    case "signed-in":
      // Until the temporary password is replaced, the API answers nothing else.
      if (
        snapshot.user.mustChangePassword === true &&
        pathname !== CHANGE_PASSWORD_PATH
      ) {
        return <Navigate to={CHANGE_PASSWORD_PATH} replace />;
      }
      // An open page would keep showing what it read with the previous role.
      return (
        <SessionUserContext key={snapshot.user.role} value={snapshot.user}>
          {!route.roles.includes(snapshot.user.role)
            ? noAccess
            : route.ready
              ? children
              : notAvailable}
        </SessionUserContext>
      );
  }
}
