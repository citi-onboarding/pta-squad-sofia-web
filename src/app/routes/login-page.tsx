import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { Navigate, useLocation } from "react-router-dom";

import { LoginForm } from "@/features/auth/components/login-form";
import type { Filled } from "@/features/auth/components/login-form";
import type { Session } from "@/features/auth/session/session";

import { readSignInState, returnPage } from "../return-page";
import { SessionRestoreFailed } from "./session-restore-failed";
import { Logo } from "./logo";
import { OpeningSplash } from "./opening-splash";
import { SessionRestoring } from "./session-restoring";
import { SignInDrawing } from "./sign-in-drawing";
import { FOOT_BARS, FOOT_BARS_PHONE } from "./sign-in-drawing-data";
import { useWideScreen } from "./use-wide-screen";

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
          <SignInScreen
            session={session}
            expired={(snapshot.reason ?? reason) === "expired"}
          />
        </>
      );
  }
}

type SignInScreenProps = {
  session: Session;
  expired: boolean;
};

// Where the line from the ball meets the email field: its height in the
// drawing, and the piece that crosses the light side up to the conductor line.
type Lead = { drawingY: number; top: number; width: number };

// The conductor line sits this far left of the fields on a computer.
const RAIL_OFFSET = 27;

function readLead(main: HTMLElement, column: HTMLElement): Lead | null {
  const svg = main.querySelector<SVGSVGElement>("[data-sign-in-drawing]");
  const email = main.querySelector<HTMLInputElement>("input[name=email]");
  const matrix = svg?.getScreenCTM?.();
  if (!matrix || !email) return null;
  const field = email.getBoundingClientRect();
  const box = column.getBoundingClientRect();
  const y = field.top + field.height / 2;
  return {
    drawingY: new DOMPoint(0, y).matrixTransform(matrix.inverse()).y,
    top: y - box.top - 1,
    width: Math.max(0, field.left - RAIL_OFFSET - box.left),
  };
}

// The approved sign-in page: the navy side with the ball, and the form with a
// conductor line that runs from the ball through the fields.
function SignInScreen({ session, expired }: SignInScreenProps) {
  const wide = useWideScreen();
  const [filled, setFilled] = useState<Filled>({
    email: false,
    password: false,
  });
  const onFilledChange = useCallback((next: Filled) => setFilled(next), []);
  const mainRef = useRef<HTMLElement>(null);
  const columnRef = useRef<HTMLDivElement>(null);
  const [lead, setLead] = useState<Lead | null>(null);

  useLayoutEffect(() => {
    const main = mainRef.current;
    const column = columnRef.current;
    if (!wide || !main || !column) {
      setLead(null);
      return;
    }
    const measure = () => setLead(readLead(main, column));
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(main);
    observer.observe(column);
    return () => observer.disconnect();
  }, [wide]);

  return (
    <main
      ref={mainRef}
      className="flex min-h-screen flex-col caret-primary selection:bg-accent-soft selection:text-primary desktop-sm:flex-row"
    >
      <div className="sign-in-panel relative z-10 h-65 shrink-0 overflow-hidden bg-primary desktop-sm:h-auto desktop-sm:min-h-140 desktop-sm:min-w-140 desktop-sm:flex-3">
        <SignInDrawing
          email={filled.email}
          password={filled.password}
          wide={wide}
          leadY={lead?.drawingY ?? null}
        />
        <Logo
          on="dark"
          className="sign-in-logo absolute top-lg left-lg h-6.5 desktop-sm:top-14 desktop-sm:left-14 desktop-sm:h-9"
        />
      </div>
      <div
        ref={columnRef}
        className="relative flex flex-1 justify-center overflow-hidden px-lg pt-lg pb-4xl desktop-sm:min-w-105 desktop-sm:flex-2 desktop-sm:items-center desktop-sm:px-[clamp(32px,5vw,72px)] desktop-sm:pt-2xl desktop-sm:pb-30"
      >
        <div aria-hidden="true" className="sign-in-curtain" />
        {lead ? (
          <div
            aria-hidden="true"
            className={`sign-in-lead absolute left-0 h-0.5 transition-colors duration-500 ease-base ${filled.email ? "bg-accent" : "bg-on-primary-subtle/45"}`}
            style={{ top: lead.top, width: lead.width }}
          />
        ) : null}
        <div className="sign-in-content flex w-full max-w-110 flex-col">
          <p className="mb-3.5 text-eyebrow text-muted">DistriLux</p>
          <p className="mb-7 font-display text-title-page text-primary desktop-sm:mb-10 desktop-sm:text-display">
            Portal
            <br />
            <span className="inline-block pl-6 desktop-sm:pl-10">
              de pedidos
            </span>
          </p>
          <h1 className="mb-1 font-display text-2xl leading-7.5 font-bold text-primary desktop-sm:mb-1.5">
            Entrar
          </h1>
          <p className="mb-lg text-body text-muted desktop-sm:mb-7 desktop-sm:text-base">
            Use o e-mail e a senha da DistriLux.
          </p>
          <LoginForm
            session={session}
            expired={expired}
            onFilledChange={onFilledChange}
          />
        </div>
        <p className="sign-in-foot absolute bottom-16 left-[clamp(32px,5vw,72px)] hidden text-small text-muted desktop-sm:block">
          © 2026 DistriLux
        </p>
        <FootBars />
      </div>
    </main>
  );
}

// A strip of bars at the foot of the light side, as on the navy side.
function FootBars() {
  return (
    <>
      <svg
        aria-hidden="true"
        focusable="false"
        viewBox="0 0 600 48"
        preserveAspectRatio="none"
        className="sign-in-foot absolute inset-x-0 bottom-0 hidden h-12 w-full fill-primary opacity-8 desktop-sm:block"
      >
        {FOOT_BARS.map(([x, y, height]) => (
          <rect key={x} x={x} y={y} width="2.8" height={height} rx="1.4" />
        ))}
      </svg>
      <svg
        aria-hidden="true"
        focusable="false"
        viewBox="0 0 390 36"
        preserveAspectRatio="none"
        className="sign-in-foot absolute inset-x-0 bottom-0 h-9 w-full fill-primary opacity-8 desktop-sm:hidden"
      >
        {FOOT_BARS_PHONE.map(([x, y, height]) => (
          <rect key={x} x={x} y={y} width="2.4" height={height} rx="1.2" />
        ))}
      </svg>
    </>
  );
}
