import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  render,
  screen,
  waitFor,
  within,
  configure,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { ToastProvider } from "@/shared/ui/toast";

import { TemporaryPasswordDialog } from "../components/temporary-password-dialog";
import { UserFormDialog } from "../components/user-form-dialog";
import {
  adminUser,
  client,
  erpSellers,
  SELLER_ID,
  sellerUser,
  simulate,
} from "./access-fixtures";

// The CI runner is slower than a laptop: wait longer for what is async.
configure({ asyncUtilTimeout: 5000 });

// Spec: access — "Temporary password": the password does not remain after the
// answer. The query cache keeps the variables of a mutation for minutes, so no
// password may travel as one.
vi.setConfig({ testTimeout: 20_000 });
const PASSWORD = "Temporaria-2026";

// The dialog moves the focus to its first field after it opens. Typing before
// that lands in the wrong field on a slow machine (CI), so wait for it.
async function focusSettled() {
  await waitFor(() => {
    const active = document.activeElement;
    expect(active?.tagName).toBe("INPUT");
    expect(screen.getByRole("dialog")).toContainElement(active as HTMLElement);
  });
}

async function setUp(
  element: (queryClient: QueryClient) => React.ReactElement,
) {
  const queryClient = new QueryClient();
  render(
    <QueryClientProvider client={queryClient}>
      <ToastProvider>{element(queryClient)}</ToastProvider>
    </QueryClientProvider>,
  );
  const dialog = () => within(screen.getByRole("dialog"));
  await focusSettled();
  return { queryClient, dialog, user: userEvent.setup() };
}

const heldVariables = (queryClient: QueryClient) =>
  JSON.stringify(
    queryClient
      .getMutationCache()
      .getAll()
      .map((mutation) => mutation.state.variables ?? null),
  );

describe("the password is not kept in the cache", () => {
  it("after a new temporary password", async () => {
    simulate(
      "post",
      `api/v1/users/${SELLER_ID}/temporary-password`,
      sellerUser,
    );
    const onOpenChange = vi.fn();
    const { queryClient, dialog, user } = await setUp(() => (
      <TemporaryPasswordDialog
        client={client}
        user={sellerUser}
        open
        onOpenChange={onOpenChange}
      />
    ));

    await user.type(dialog().getByLabelText("Senha temporária"), PASSWORD);
    await user.type(
      dialog().getByLabelText("Repita a senha temporária"),
      PASSWORD,
    );
    await user.click(dialog().getByRole("button", { name: "Definir senha" }));

    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
    expect(heldVariables(queryClient)).not.toContain(PASSWORD);
  });

  it("after creating an account", async () => {
    simulate("get", "api/v1/admin/erp-sellers", { sellers: erpSellers });
    simulate("post", "api/v1/users", { ...adminUser, role: "FINANCE" }, 201);
    const onOpenChange = vi.fn();
    const { queryClient, dialog, user } = await setUp(() => (
      <UserFormDialog
        client={client}
        user={null}
        currentUserId={adminUser.id}
        open
        onOpenChange={onOpenChange}
      />
    ));

    await user.type(dialog().getByLabelText("Nome"), "Financeiro Fictício");
    await user.type(dialog().getByLabelText("E-mail"), "fin@example.com");
    await user.selectOptions(dialog().getByLabelText("Perfil"), "FINANCE");
    await user.type(dialog().getByLabelText("Senha temporária"), PASSWORD);
    await user.type(
      dialog().getByLabelText("Repita a senha temporária"),
      PASSWORD,
    );
    await user.click(dialog().getByRole("button", { name: "Criar usuário" }));

    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
    expect(heldVariables(queryClient)).not.toContain(PASSWORD);
  });
});
