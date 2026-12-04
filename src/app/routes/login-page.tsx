import { useEffect, useSyncExternalStore } from "react";
import { Navigate, useLocation } from "react-router-dom";

import { LoginForm } from "@/features/auth/components/login-form";
import type { Session } from "@/features/auth/session/session";

import { readSignInState, returnPage } from "../return-page";
import { SessionRestoreFailed } from "./session-restore-failed";
import { Logo } from "./logo";
import { OpeningSplash } from "./opening-splash";
import { SessionRestoring } from "./session-restoring";
import { SignInDrawing } from "./sign-in-drawing";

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
        <>
          <OpeningSplash />
          <main className="flex min-h-screen flex-col desktop-sm:flex-row">
            <div className="relative flex flex-col justify-between gap-lg overflow-hidden bg-primary p-lg text-on-primary desktop-sm:flex-3 desktop-sm:p-2xl">
              <SignInDrawing />
              <Logo on="dark" className="relative h-7.5 self-start" />
              <p className="relative font-display text-title-page desktop-sm:text-display">
                Portal de
                <br />
                Pedidos
              </p>
              {/* Keeps the title in the middle of the block. */}
              <span aria-hidden="true" />
            </div>
            <div className="flex flex-1 items-center justify-center px-lg py-xl desktop-sm:flex-2">
              <div className="flex w-full max-w-95 flex-col gap-lg">
                <div className="flex flex-col gap-sm">
                  <h1 className="text-display-mobile text-primary tablet:text-title-page">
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
        </>
      );
  }
}
