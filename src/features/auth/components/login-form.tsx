import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { z } from "zod";

import { Alert } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";
import { TextField } from "@/shared/ui/text-field";

import type { Session, SignInResult } from "../session/session";

const credentialsSchema = z.object({
  // The browser already removes the spaces around an email field.
  email: z.email({ error: "Digite um e-mail válido." }),
  password: z.string().min(1, { error: "Digite a sua senha." }),
});

// The same message for a wrong password and a locked account: it must not tell
// which emails have an account.
const MESSAGES = {
  expired: "Sua sessão expirou. Entre de novo para continuar.",
  refused: "E-mail ou senha incorretos",
  "too-many-attempts": "Muitas tentativas. Aguarde 15 minutos e tente de novo.",
  unavailable: "Não foi possível entrar agora. Tente de novo em instantes.",
} as const;

type LoginFormProps = {
  session: Pick<Session, "signIn" | "tooManyAttemptsTimeLeft">;
  expired: boolean;
};

export function LoginForm({ session, expired }: LoginFormProps) {
  // Uncontrolled fields: the password is in no React state.
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const [submitting, setSubmitting] = useState(false);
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
      {message ? (
        <Alert
          tone={
            message === "expired"
              ? "info"
              : message === "refused"
                ? "attention"
                : "error"
          }
          title={MESSAGES[message]}
        >
          {null}
        </Alert>
      ) : null}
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
        type="password"
        autoComplete="current-password"
        error={errors.password}
      />
      <Button type="submit" variant="primary" size="large" loading={submitting}>
        {submitting ? "Entrando…" : "Entrar"}
      </Button>
    </form>
  );
}
