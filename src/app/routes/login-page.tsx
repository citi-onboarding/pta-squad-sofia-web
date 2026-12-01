import { useEffect, useSyncExternalStore } from "react";
import { Navigate, useLocation } from "react-router-dom";

import { LoginForm } from "@/features/auth/components/login-form";
import type { Session } from "@/features/auth/session/session";

import { readSignInState, returnPage } from "../return-page";
import { SessionRestoreFailed } from "./session-restore-failed";
import { SessionRestoring } from "./session-restoring";

type LoginPageProps = {
  session: Session;
};

export function LoginPage({ session }: LoginPageProps) {
  const { from, reason } = readSignInState(useLocation().state);
  const snapshot = useSyncExternalStore(session.subscribe, session.getSnapshot);
  const { status } = snapshot;

  useEffect(() => {
    if (status === "restoring") void session.restore();
  }, [session, status]);

  switch (snapshot.status) {
    case "signed-in":
      return <Navigate to={returnPage(from)} replace />;

    case "restoring":
      return <SessionRestoring />;

    case "restore-failed":
      return (
        <SessionRestoreFailed
          onRetry={() => void session.restore()}
          onSignOut={() => void session.signOut()}
        />
      );

    case "signed-out":
      return (
        <main className="flex min-h-screen flex-col lg:flex-row">
          <div className="flex flex-col justify-between gap-lg bg-primary p-lg text-on-primary lg:flex-[3] lg:p-2xl">
            <p className="font-display text-title">DistriLux</p>
            <p className="font-display text-display-mobile lg:text-display">
              Portal de Pedidos
            </p>
          </div>
          <div className="flex flex-1 items-center justify-center px-lg py-xl lg:flex-[2]">
            <div className="flex w-full max-w-95 flex-col gap-lg">
              <div className="flex flex-col gap-sm">
                <h1 className="text-display-mobile text-primary md:text-title-page">
                  Entrar
                </h1>
                <p className="text-body text-muted">
                  Use o e-mail e a senha da DistriLux.
                </p>
              </div>
              <LoginForm
                session={session}
                expired={(snapshot.reason ?? reason) === "expired"}
              />
            </div>
          </div>
        </main>
      );
  }
}
