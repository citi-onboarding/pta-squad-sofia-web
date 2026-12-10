import { render, screen, configure } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { DeactivateDialog } from "../components/deactivate-dialog";
import { sellerUser } from "./access-fixtures";

// The CI runner is slower than a laptop: wait longer for what is async.
configure({ asyncUtilTimeout: 5000 });

// Spec: access — "Deactivate and reactivate": deactivating asks for a
// confirmation, since it ends the sessions of the person.
function setUp(pending = false) {
  const onConfirm = vi.fn();
  const onCancel = vi.fn();
  render(
    <DeactivateDialog
      user={sellerUser}
      pending={pending}
      onConfirm={onConfirm}
      onCancel={onCancel}
    />,
  );
  return { onConfirm, onCancel, user: userEvent.setup() };
}

describe("DeactivateDialog", () => {
  it("names the account and says that its sessions end", () => {
    setUp();

    expect(
      screen.getByRole("dialog", { name: "Desativar Vendedora Fictícia?" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/sessões abertas desta pessoa serão encerradas/),
    ).toBeInTheDocument();
  });

  it("confirms only on Desativar", async () => {
    const { onConfirm, onCancel, user } = setUp();

    await user.click(screen.getByRole("button", { name: "Desativar" }));

    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onCancel).not.toHaveBeenCalled();
  });

  it("gives up on Cancelar without confirming", async () => {
    const { onConfirm, onCancel, user } = setUp();

    await user.click(screen.getByRole("button", { name: "Cancelar" }));

    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it("blocks Cancelar while it is deactivating", () => {
    setUp(true);

    expect(screen.getByRole("button", { name: "Cancelar" })).toBeDisabled();
  });
});
