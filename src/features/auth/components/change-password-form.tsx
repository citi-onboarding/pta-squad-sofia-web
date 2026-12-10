import { useRef, useState } from "react";
import type { FormEvent } from "react";

import type { ApiClient } from "@/shared/lib/api/create-client";
import { problemMessage } from "@/shared/lib/api/problem-message";
import {
  passwordRules,
  passwordViolations,
} from "@/shared/lib/password-policy";
import { Alert } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";
import { TextField } from "@/shared/ui/text-field";

import { changePassword } from "../api/change-password";

type ChangePasswordFormProps = {
  client: ApiClient;
  // Reads the person again once the API accepted the change.
  refreshUser: () => Promise<void>;
  // True while the account still has a temporary password.
  pending: boolean;
  // Called after a change that was mandatory.
  onDone: () => void;
};

type Errors = { current?: string; next?: string; again?: string };
type Outcome = { tone: "ok" | "error"; title: string } | null;

const UNAVAILABLE = "Não foi possível trocar a senha agora.";

// The passwords live in the fields only: React keeps which rules are met, never
// the text.
export function ChangePasswordForm({
  client,
  refreshUser,
  pending,
  onDone,
}: ChangePasswordFormProps) {
  const currentRef = useRef<HTMLInputElement>(null);
  const nextRef = useRef<HTMLInputElement>(null);
  const againRef = useRef<HTMLInputElement>(null);
  const [rules, setRules] = useState(() => passwordRules(""));
  const [errors, setErrors] = useState<Errors>({});
  const [outcome, setOutcome] = useState<Outcome>(null);
  const [submitting, setSubmitting] = useState(false);

  function erase() {
    for (const ref of [currentRef, nextRef, againRef]) {
      if (ref.current) ref.current.value = "";
    }
    setRules(passwordRules(""));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const current = currentRef.current?.value ?? "";
    const next = nextRef.current?.value ?? "";
    const again = againRef.current?.value ?? "";
    if (submitting) return;

    const found: Errors = {};
    if (!current) found.current = "Digite a senha atual.";
    if (passwordViolations(next).length > 0) {
      found.next = "A nova senha não segue as regras.";
    } else if (next === current) {
      found.next = "A nova senha precisa ser diferente da atual.";
    }
    if (again !== next) found.again = "As senhas não são iguais.";
    setErrors(found);
    setOutcome(null);
    if (Object.keys(found).length > 0) return;

    setSubmitting(true);
    try {
      await changePassword(client, {
        currentPassword: current,
        newPassword: next,
      });
    } catch (error) {
      erase();
      setSubmitting(false);
      setOutcome({ tone: "error", title: problemMessage(error, UNAVAILABLE) });
      return;
    }
    erase();
    // The change is done even if the person cannot be read again right now.
    await refreshUser().catch(() => undefined);
    setSubmitting(false);
    if (pending) onDone();
    else setOutcome({ tone: "ok", title: "Senha alterada." });
  }

  return (
    <form
      method="post"
      noValidate
      className="flex max-w-110 flex-col gap-lg"
      onSubmit={(event) => void handleSubmit(event)}
    >
      {outcome ? (
        <Alert tone={outcome.tone} title={outcome.title}>
          {null}
        </Alert>
      ) : null}
      <TextField
        ref={currentRef}
        label="Senha atual"
        name="currentPassword"
        type="password"
        autoComplete="current-password"
        error={errors.current}
      />
      <TextField
        ref={nextRef}
        label="Nova senha"
        name="newPassword"
        type="password"
        autoComplete="new-password"
        onInput={(event) => setRules(passwordRules(event.currentTarget.value))}
        error={errors.next}
      />
      <ul aria-label="Regras da senha" className="flex flex-col gap-xs">
        {rules.map((rule) => (
          <li
            key={rule.message}
            className={`text-small ${rule.met ? "text-status-ok-ink" : "text-muted"}`}
          >
            {rule.message}
            <span className="sr-only">
              {rule.met ? " atendida" : " não atendida"}
            </span>
          </li>
        ))}
      </ul>
      <TextField
        ref={againRef}
        label="Repita a nova senha"
        name="newPasswordAgain"
        type="password"
        autoComplete="new-password"
        error={errors.again}
      />
      <Button type="submit" variant="primary" loading={submitting}>
        Trocar senha
      </Button>
    </form>
  );
}
