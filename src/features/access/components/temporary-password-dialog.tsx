import { useMutation, useQueryClient } from "@tanstack/react-query";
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
import { PasswordRules } from "@/shared/ui/password-rules";
import { TextField } from "@/shared/ui/text-field";
import { useToast } from "@/shared/ui/use-toast";

import { setTemporaryPassword } from "../api/users";
import { USERS_KEY } from "../queries/access-queries";
import type { User } from "../types/user";
import { FormDialog } from "./form-dialog";

type TemporaryPasswordDialogProps = {
  client: ApiClient;
  user: User;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

// The password is in the field only: nothing keeps it after the answer.
export function TemporaryPasswordDialog({
  client,
  user,
  open,
  onOpenChange,
}: TemporaryPasswordDialogProps) {
  const passwordRef = useRef<HTMLInputElement>(null);
  const againRef = useRef<HTMLInputElement>(null);
  const [rules, setRules] = useState(() => passwordRules(""));
  const [error, setError] = useState<string>();
  const [againError, setAgainError] = useState<string>();
  const toast = useToast();
  const queryClient = useQueryClient();
  // The query cache keeps the variables of a mutation for minutes, so the
  // password travels in a ref and never as a variable.
  const sending = useRef("");
  const mutation = useMutation({
    mutationFn: () => setTemporaryPassword(client, user.id, sending.current),
    onSuccess: () => {
      toast.showSuccess("Nova senha temporária definida.");
      onOpenChange(false);
    },
    onSettled: () => {
      sending.current = "";
      if (passwordRef.current) passwordRef.current.value = "";
      if (againRef.current) againRef.current.value = "";
      setRules(passwordRules(""));
      // Not returned: the answer must show now, not after the list reloads.
      void queryClient.invalidateQueries({ queryKey: USERS_KEY });
    },
  });

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const password = passwordRef.current?.value ?? "";
    if (mutation.isPending) return;

    const again = againRef.current?.value ?? "";
    const broken = passwordViolations(password).length > 0;
    setError(broken ? "A senha temporária não segue as regras." : undefined);
    setAgainError(again !== password ? "As senhas não são iguais." : undefined);
    if (broken || again !== password) return;
    sending.current = password;
    mutation.mutate();
  }

  return (
    <FormDialog
      title={`Nova senha temporária de ${user.name}`}
      open={open}
      onOpenChange={(next) => {
        if (!mutation.isPending) onOpenChange(next);
      }}
    >
      <form noValidate className="flex flex-col gap-md" onSubmit={handleSubmit}>
        <p className="text-body text-muted">
          A pessoa entra com esta senha e precisa trocá-la no primeiro acesso.
          As sessões abertas dela são encerradas.
        </p>
        {mutation.isError ? (
          <Alert
            tone="error"
            title={problemMessage(
              mutation.error,
              "Não foi possível definir a senha agora. Tente de novo.",
              "Não é possível definir uma senha temporária para a sua própria conta.",
            )}
          >
            {null}
          </Alert>
        ) : null}
        <TextField
          ref={passwordRef}
          label="Senha temporária"
          name="temporaryPassword"
          type="password"
          autoComplete="new-password"
          onInput={(event) =>
            setRules(passwordRules(event.currentTarget.value))
          }
          error={error}
        />
        <PasswordRules rules={rules} />
        <TextField
          ref={againRef}
          label="Repita a senha temporária"
          name="temporaryPasswordAgain"
          type="password"
          autoComplete="new-password"
          error={againError}
        />
        <div className="flex flex-wrap justify-end gap-sm">
          <Button
            disabled={mutation.isPending}
            onClick={() => onOpenChange(false)}
          >
            Cancelar
          </Button>
          <Button type="submit" variant="primary" loading={mutation.isPending}>
            Definir senha
          </Button>
        </div>
      </form>
    </FormDialog>
  );
}
