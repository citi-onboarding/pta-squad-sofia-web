import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it } from "vitest";

import { AmendmentsDetail } from "../components/amendments-detail";
import type { Contract } from "../types/contract";

import { surubim } from "./contracts-fixtures";

// Spec: contracts — "Amendments".
const twoAmendments: Contract = {
  ...surubim,
  amendments: [
    { number: 1, signedAt: "2026-11-03" },
    { number: 2, signedAt: null },
  ],
};

// The screen around the panel: a button opens it, and closing clears it.
function Screen({ contract }: { contract: Contract }) {
  const [open, setOpen] = useState<Contract | null>(null);

  return (
    <>
      <button type="button" onClick={() => setOpen(contract)}>
        1 aditivo
      </button>
      <AmendmentsDetail contract={open} onClose={() => setOpen(null)} />
    </>
  );
}

async function openPanel(contract: Contract) {
  const user = userEvent.setup();
  render(<Screen contract={contract} />);
  const trigger = screen.getByRole("button", { name: "1 aditivo" });
  await user.click(trigger);
  const dialog = await screen.findByRole("dialog", {
    name: `Aditivos do ${contract.number}`,
  });
  return { user, trigger, dialog };
}

const rowsOf = (dialog: HTMLElement) =>
  within(within(dialog).getByRole("table", { name: "Aditivos" }))
    .getAllByRole("row")
    .map((row) =>
      [
        ...within(row).queryAllByRole("columnheader"),
        ...within(row).queryAllByRole("cell"),
      ].map((cell) => cell.textContent),
    );

describe("AmendmentsDetail", () => {
  it("shows nothing while no contract is chosen", () => {
    render(<AmendmentsDetail contract={null} onClose={() => undefined} />);

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("lists the Surubim first amendment with its signing date", async () => {
    const { dialog } = await openPanel(surubim);

    expect(dialog).toHaveTextContent("Comercial Surubim Ltda");
    expect(rowsOf(dialog)).toEqual([
      ["Nº aditivo", "Assinado em"],
      ["1º", "03/11/2026"],
    ]);
  });

  it("lists two amendments, with a dash for a missing date", async () => {
    const { dialog } = await openPanel(twoAmendments);

    expect(rowsOf(dialog)).toEqual([
      ["Nº aditivo", "Assinado em"],
      ["1º", "03/11/2026"],
      ["2º", "—"],
    ]);
  });

  it("names the customer by code when the API has no name", async () => {
    const { dialog } = await openPanel({ ...surubim, customerName: null });

    expect(dialog).toHaveTextContent("C0014");
  });

  it("names the customer by code when the API sends a blank name", async () => {
    const { dialog } = await openPanel({ ...surubim, customerName: "   " });

    expect(dialog).toHaveTextContent("C0014");
  });

  it("closes with Esc and gives the focus back to the button that opened it", async () => {
    const { user, trigger } = await openPanel(surubim);

    await user.keyboard("{Escape}");

    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    await waitFor(() => expect(trigger).toHaveFocus());
  });

  it("closes with Fechar and gives the focus back", async () => {
    const { user, trigger, dialog } = await openPanel(surubim);

    await user.click(within(dialog).getByRole("button", { name: "Fechar" }));

    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    await waitFor(() => expect(trigger).toHaveFocus());
  });
});
