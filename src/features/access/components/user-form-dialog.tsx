import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";
import type { FormEvent } from "react";
import { z } from "zod";

import type { ApiClient } from "@/shared/lib/api/create-client";
import { problemMessage } from "@/shared/lib/api/problem-message";
import {
  passwordRules,
  passwordViolations,
} from "@/shared/lib/password-policy";
import { Alert } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";
import { PasswordRules } from "@/shared/ui/password-rules";
import { SelectField } from "@/shared/ui/select-field";
import { TextField } from "@/shared/ui/text-field";
import { useToast } from "@/shared/ui/use-toast";

import { createUser, updateUser } from "../api/users";
import { ROLE_LABELS, ROLES } from "../lib/role-labels";
import {
  ERP_SELLERS_KEY,
  erpSellersQueryOptions,
  USERS_KEY,
} from "../queries/access-queries";
import type { User, UserChanges, UserRole } from "../types/user";
import { FormDialog } from "./form-dialog";

type UserFormDialogProps = {
  client: ApiClient;
  // The account being edited; null creates one.
  user: User | null;
  currentUserId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

type Errors = {
  name?: string;
  email?: string;
  seller?: string;
  password?: string;
  again?: string;
};

type Save =
  | { kind: "create"; body: Parameters<typeof createUser>[1] }
  | { kind: "edit"; changes: UserChanges };

const FAILURE = "Não foi possível salvar agora. Tente de novo.";
const CONFLICT = "Já existe uma conta com este e-mail ou vendedor do ERP.";
const emailSchema = z.email();

const customers = (count: number) =>
  `${count} ${count === 1 ? "cliente" : "clientes"}`;

export function UserFormDialog({
  client,
  user,
  currentUserId,
  open,
  onOpenChange,
}: UserFormDialogProps) {
  const [name, setName] = useState(user?.name ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [role, setRole] = useState<UserRole>(user?.role ?? "SELLER");
  const [seller, setSeller] = useState(user?.erpSellerCode ?? "");
  const passwordRef = useRef<HTMLInputElement>(null);
  const againRef = useRef<HTMLInputElement>(null);
  const [rules, setRules] = useState(() => passwordRules(""));
  const [errors, setErrors] = useState<Errors>({});
  const toast = useToast();
  const queryClient = useQueryClient();
  const own = user !== null && user.id === currentUserId;
  const sellers = useQuery({
    ...erpSellersQueryOptions(client),
    enabled: open && role === "SELLER",
  });

  // The query cache keeps the variables of a mutation for minutes, and a new
  // account's body holds its password: it travels in a ref, never as a variable.
  const saving = useRef<Save | null>(null);
  const mutation = useMutation({
    mutationFn: () => {
      const save = saving.current!;
      return save.kind === "create"
        ? createUser(client, save.body)
        : updateUser(client, user!.id, save.changes);
    },
    onSuccess: () => {
      toast.showSuccess(
        saving.current?.kind === "create"
          ? "Usuário criado."
          : "Usuário atualizado.",
      );
      onOpenChange(false);
    },
    onSettled: () => {
      saving.current = null;
      if (passwordRef.current) passwordRef.current.value = "";
      if (againRef.current) againRef.current.value = "";
      setRules(passwordRules(""));
      // Not returned: the answer must show now, not after the lists reload.
      void queryClient.invalidateQueries({ queryKey: USERS_KEY });
      void queryClient.invalidateQueries({ queryKey: ERP_SELLERS_KEY });
    },
  });

  function changesOf(account: User): UserChanges {
    const changes: UserChanges = {};
    if (name.trim() !== account.name) changes.name = name.trim();
    if (email.trim() !== account.email) changes.email = email.trim();
    if (role !== account.role) changes.role = role;
    // The API stores no ERP seller for another role.
    if (role === "SELLER" && seller !== (account.erpSellerCode ?? "")) {
      changes.erpSellerCode = seller;
    }
    return changes;
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (mutation.isPending) return;

    const password = passwordRef.current?.value ?? "";
    const found: Errors = {};
    if (!name.trim()) found.name = "Digite o nome.";
    if (!emailSchema.safeParse(email.trim()).success) {
      found.email = "Digite um e-mail válido.";
    }
    if (role === "SELLER" && !seller) {
      found.seller = "Escolha o vendedor do ERP.";
    }
    if (!user && passwordViolations(password).length > 0) {
      found.password = "A senha temporária não segue as regras.";
    }
    if (!user && (againRef.current?.value ?? "") !== password) {
      found.again = "As senhas não são iguais.";
    }
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    if (!user) {
      saving.current = {
        kind: "create",
        body: {
          name: name.trim(),
          email: email.trim(),
          role,
          ...(role === "SELLER" && { erpSellerCode: seller }),
          password,
        },
      };
      mutation.mutate();
      return;
    }

    const changes = changesOf(user);
    if (Object.keys(changes).length === 0) {
      onOpenChange(false);
      return;
    }
    saving.current = { kind: "edit", changes };
    mutation.mutate();
  }

  const list = sellers.data ?? [];
  const known = list.some((item) => item.name === seller);

  return (
    <FormDialog
      title={user ? `Editar ${user.name}` : "Novo usuário"}
      open={open}
      onOpenChange={(next) => {
        if (!mutation.isPending) onOpenChange(next);
      }}
    >
      <form noValidate className="flex flex-col gap-md" onSubmit={handleSubmit}>
        {mutation.isError ? (
          <Alert
            tone="error"
            title={problemMessage(mutation.error, FAILURE, CONFLICT)}
          >
            {null}
          </Alert>
        ) : null}
        <TextField
          label="Nome"
          name="name"
          autoComplete="off"
          value={name}
          onChange={(event) => setName(event.target.value)}
          error={errors.name}
        />
        <TextField
          label="E-mail"
          name="email"
          type="email"
          autoComplete="off"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          error={errors.email}
        />
        <SelectField
          label="Perfil"
          name="role"
          value={role}
          disabled={own}
          helpText={
            own ? "Você não pode mudar o seu próprio perfil." : undefined
          }
          onChange={(event) => setRole(event.target.value as UserRole)}
        >
          {ROLES.map((value) => (
            <option key={value} value={value}>
              {ROLE_LABELS[value]}
            </option>
          ))}
        </SelectField>
        {role === "SELLER" ? (
          <SelectField
            label="Vendedor do ERP"
            name="erpSeller"
            value={seller}
            onChange={(event) => setSeller(event.target.value)}
            error={errors.seller}
          >
            <option value="">
              {sellers.isPending ? "Carregando…" : "Escolha o vendedor"}
            </option>
            {seller && !known ? <option value={seller}>{seller}</option> : null}
            {list.map((item) => {
              const other = item.user !== null && item.user.id !== user?.id;
              return (
                <option key={item.name} value={item.name} disabled={other}>
                  {`${item.name} — ${customers(item.customerCount)}${
                    other ? ` — em uso por ${item.user!.name}` : ""
                  }`}
                </option>
              );
            })}
          </SelectField>
        ) : null}
        {sellers.isError && role === "SELLER" ? (
          <Alert
            tone="error"
            title="Não foi possível carregar os vendedores do ERP."
          >
            {null}
          </Alert>
        ) : null}
        {user ? null : (
          <>
            <TextField
              ref={passwordRef}
              label="Senha temporária"
              name="temporaryPassword"
              type="password"
              autoComplete="new-password"
              helpText="A pessoa precisa trocá-la no primeiro acesso."
              onInput={(event) =>
                setRules(passwordRules(event.currentTarget.value))
              }
              error={errors.password}
            />
            <PasswordRules rules={rules} />
            <TextField
              ref={againRef}
              label="Repita a senha temporária"
              name="temporaryPasswordAgain"
              type="password"
              autoComplete="new-password"
              error={errors.again}
            />
          </>
        )}
        <div className="flex flex-wrap justify-end gap-sm">
          <Button
            disabled={mutation.isPending}
            onClick={() => onOpenChange(false)}
          >
            Cancelar
          </Button>
          <Button type="submit" variant="primary" loading={mutation.isPending}>
            {user ? "Salvar" : "Criar usuário"}
          </Button>
        </div>
      </form>
    </FormDialog>
  );
}
