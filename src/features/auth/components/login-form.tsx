import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { z } from "zod";

import { Alert } from "@/shared/ui/alert";
import type { AlertProps } from "@/shared/ui/alert";
import { BoltIcon } from "@/shared/ui/bolt-icon";
import { Button } from "@/shared/ui/button";
import { TextField } from "@/shared/ui/text-field";

import type { Session, SignInResult } from "../session/session";

const credentialsSchema = z.object({
  // The browser already removes the spaces around an email field.
  email: z.email({ error: "Digite um e-mail válido." }),
  password: z.string().min(1, { error: "Digite a sua senha." }),
});

type Message = {
  tone: AlertProps["tone"];
  icon?: AlertProps["icon"];
  title: string;
  sentence?: string;
};

// The same message for a wrong password and a locked account: it must not tell
// which emails have an account. None tells how many attempts are left.
const MESSAGES = {
  expired: {
    tone: "info",
    icon: "clock",
    title: "Sua sessão expirou",
    sentence: "Entre de novo para continuar.",
  },
  refused: { tone: "attention", title: "E-mail ou senha incorretos." },
  "too-many-attempts": {
    tone: "error",
    icon: "clock",
    title: "Muitas tentativas.",
    sentence: "Aguarde 15 minutos e tente de novo.",
  },
  unavailable: {
    tone: "error",
    title: "Não foi possível entrar agora.",
    sentence: "Tente de novo em instantes.",
  },
} satisfies Record<string, Message>;

export type Filled = { email: boolean; password: boolean };

type LoginFormProps = {
  session: Pick<Session, "signIn" | "tooManyAttemptsTimeLeft">;
  expired: boolean;
  // Says which fields have something typed, for the drawing beside the form.
  onFilledChange?: (filled: Filled) => void;
};

// Centers of the two fields and of the button, from the top of the fields.
type Stops = { email: number; password: number; button: number };

const IDLE_LINE = "bg-on-primary-subtle/45";
const lineColor = (on: boolean) => (on ? "bg-accent" : IDLE_LINE);

function centerIn(parent: Element, child: Element | null) {
  if (!child) return 0;
  const box = child.getBoundingClientRect();
  return box.top + box.height / 2 - parent.getBoundingClientRect().top;
}

export function LoginForm({
  session,
  expired,
  onFilledChange,
}: LoginFormProps) {
  // Uncontrolled fields: the password is in no React state.
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const [submitting, setSubmitting] = useState(false);
  const [showsPassword, setShowsPassword] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>(
    {},
  );
  const [message, setMessage] = useState<keyof typeof MESSAGES | null>(
    expired ? "expired" : null,
  );
  // Only whether each field is empty: the password itself stays out of React.
  const [filled, setFilled] = useState<Filled>({
    email: false,
    password: false,
  });
  const fieldsRef = useRef<HTMLDivElement>(null);
  const [stops, setStops] = useState<Stops | null>(null);

  function readFilled() {
    const next = {
      email: Boolean(emailRef.current?.value),
      password: Boolean(passwordRef.current?.value),
    };
    setFilled((current) =>
      current.email === next.email && current.password === next.password
        ? current
        : next,
    );
  }

  useEffect(() => {
    onFilledChange?.(filled);
  }, [filled, onFilledChange]);

  // The conductor line beside the fields follows them when a message or an
  // error changes their height.
  useLayoutEffect(() => {
    const fields = fieldsRef.current;
    if (!fields) return;
    const measure = () =>
      setStops({
        email: centerIn(fields, emailRef.current),
        password: centerIn(fields, passwordRef.current),
        button: centerIn(fields, fields.querySelector("button[type=submit]")),
      });
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(fields);
    return () => observer.disconnect();
  }, []);

  // Only removes the text when its 15 minutes end. It calls nothing.
  useEffect(() => {
    if (message !== "too-many-attempts") return;

    const timer = setTimeout(
      () => setMessage(null),
      session.tooManyAttemptsTimeLeft(),
    );
    return () => clearTimeout(timer);
  }, [message, session]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const email = emailRef.current;
    const password = passwordRef.current;
    if (submitting || !email || !password) return;

    const credentials = credentialsSchema.safeParse({
      email: email.value,
      password: password.value,
    });
    if (!credentials.success) {
      const { fieldErrors } = z.flattenError(credentials.error);
      setErrors({
        email: fieldErrors.email?.[0],
        password: fieldErrors.password?.[0],
      });
      (fieldErrors.email ? email : password).focus();
      return;
    }

    setErrors({});
    setMessage(null);
    setSubmitting(true);
    const result = await session
      .signIn(credentials.data)
      .catch((): SignInResult => "unavailable");
    setSubmitting(false);
    if (result === "signed-in") return;

    setMessage(result);
    if (result !== "unavailable") {
      password.value = "";
      readFilled();
      password.focus();
    }
  }

  return (
    // POST keeps what was typed out of the URL even before this code loads.
    <form
      method="post"
      noValidate
      className="flex flex-col gap-lg"
      onSubmit={(event) => void handleSubmit(event)}
    >
      {message ? <MessageBox {...MESSAGES[message]} /> : null}
      <div
        ref={fieldsRef}
        onInput={readFilled}
        className="relative flex flex-col gap-lg"
      >
        {stops ? <ConductorLine stops={stops} filled={filled} /> : null}
        <TextField
          ref={emailRef}
          label="E-mail de trabalho"
          name="email"
          type="email"
          autoComplete="username"
          placeholder="nome@distrilux.com.br"
          autoFocus
          error={errors.email}
        />
        <TextField
          ref={passwordRef}
          label="Senha"
          name="password"
          type={showsPassword ? "text" : "password"}
          autoComplete="current-password"
          action={
            <button
              type="button"
              aria-pressed={showsPassword}
              aria-label={showsPassword ? "Ocultar senha" : "Mostrar senha"}
              onClick={() => setShowsPassword((shown) => !shown)}
              className="min-h-11 rounded-pill bg-fill px-3.5 text-small font-semibold text-primary transition duration-quick ease-quick hover:bg-rule focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              {showsPassword ? "Ocultar" : "Mostrar"}
            </button>
          }
          error={errors.password}
        />
        <Button
          type="submit"
          variant="primary"
          size="large"
          loading={submitting}
          className="min-h-16 py-2 pr-2 pl-7.5"
        >
          <span className="flex-1 text-left">
            {submitting ? "Entrando…" : "Entrar no portal"}
          </span>
          <span
            aria-hidden="true"
            className="flex size-12 shrink-0 items-center justify-center rounded-pill bg-primary"
          >
            {submitting ? (
              <svg viewBox="0 0 24 24" className="sign-in-spin size-5.5">
                <circle
                  cx="12"
                  cy="12"
                  r="8.5"
                  strokeWidth="2.5"
                  strokeDasharray="36 60"
                  strokeLinecap="round"
                  className="fill-none stroke-accent"
                />
              </svg>
            ) : (
              <BoltIcon
                className={`size-5.5 transition-colors duration-500 ease-base ${filled.email && filled.password ? "fill-accent" : "fill-muted"}`}
              />
            )}
          </span>
        </Button>
      </div>
    </form>
  );
}

type ConductorLineProps = { stops: Stops; filled: Filled };

// The line that comes from the ball and runs down the fields to the button: a
// field lights its stretch in orange once it has something typed. On a phone it
// starts at the top of the fields; on a computer it arrives from the side.
function ConductorLine({ stops, filled }: ConductorLineProps) {
  const both = filled.email && filled.password;
  const segment = "absolute w-0.5 transition-colors duration-500 ease-base";

  return (
    <div
      aria-hidden="true"
      data-testid="conductor-line"
      className="pointer-events-none absolute inset-y-0 -left-3 desktop-sm:-left-7"
    >
      <span
        className={`${segment} top-0 desktop-sm:hidden ${lineColor(filled.email)}`}
        style={{ height: stops.email }}
      />
      <span
        className={`${segment} ${lineColor(filled.password)}`}
        style={{ top: stops.email, height: stops.password - stops.email }}
      />
      <span
        className={`${segment} ${lineColor(both)}`}
        style={{ top: stops.password, height: stops.button - stops.password }}
      />
      <span
        className={`absolute -left-1.25 size-3 rounded-pill transition-colors duration-500 ease-base ${lineColor(both)}`}
        style={{ top: stops.button - 6 }}
      />
    </div>
  );
}

function MessageBox({ tone, icon, title, sentence }: Message) {
  return (
    <Alert tone={tone} icon={icon} title={title}>
      {sentence ?? null}
    </Alert>
  );
}
