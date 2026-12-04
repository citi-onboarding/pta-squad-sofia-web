import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { z } from "zod";

import { Alert } from "@/shared/ui/alert";
import type { AlertProps } from "@/shared/ui/alert";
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

type LoginFormProps = {
  session: Pick<Session, "signIn" | "tooManyAttemptsTimeLeft">;
  expired: boolean;
};

export function LoginForm({ session, expired }: LoginFormProps) {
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
      <TextField
        ref={emailRef}
        label="E-mail"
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
      <Button type="submit" variant="primary" size="large" loading={submitting}>
        {submitting ? "Entrando…" : "Entrar"}
      </Button>
    </form>
  );
}

function MessageBox({ tone, icon, title, sentence }: Message) {
  return (
    <Alert tone={tone} icon={icon} title={title}>
      {sentence ?? null}
    </Alert>
  );
}
