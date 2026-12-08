import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { ContractsTable } from "../components/contracts-table";
import type { Contract } from "../types/contract";

import {
  palmares,
  palmaresRenewed,
  sixContracts,
  surubim,
} from "./contracts-fixtures";

// Spec: contracts — "Contracts list", "Amendments" and "List states".
function renderTable(
  contracts: Contract[],
  { loading = false, onOpenAmendments = vi.fn() } = {},
) {
  render(
    <ContractsTable
      contracts={contracts}
      loading={loading}
      onOpenAmendments={onOpenAmendments}
    />,
  );
  return { onOpenAmendments };
}

const rows = () =>
  within(screen.getByRole("table")).getAllByRole("row").slice(1);

const rowOf = (name: string) =>
  rows().find((row) =>
    within(row).queryByRole("rowheader", { name: new RegExp(name) }),
  )!;

describe("ContractsTable", () => {
  it("has the card's columns in order", () => {
    renderTable(sixContracts);

    expect(
      screen.getAllByRole("columnheader").map((header) => header.textContent),
    ).toEqual([
      "Cliente",
      "Número",
      "Fim",
      "Aviso prévio",
      "Data limite",
      "Situação",
    ]);
    expect(
      screen.getByRole("table", { name: "Contratos" }),
    ).toBeInTheDocument();
  });

  it("keeps the API order: nearest deadline first, expired last", () => {
    renderTable(sixContracts);

    expect(
      rows().map(
        (row) => within(row).getByRole("rowheader").textContent?.split("C0")[0],
      ),
    ).toEqual([
      "Construções Ipojuca S.A.",
      "Construções Sobral S.A.",
      "Serviços Elétricos Palmares Ltda",
      "Comercial Surubim Ltda",
      "Materiais Belo Jardim S.A.",
      "Construtora Maracatu Ltda",
    ]);
  });

  it("shows Palmares with its number, end, notice, deadline and situation", () => {
    renderTable(sixContracts);

    const cells = within(rowOf("Palmares")).getAllByRole("cell");
    expect(cells.map((cell) => cell.textContent)).toEqual([
      "CF-2026-005",
      "28/02/2027",
      "60 dias",
      "30/12/2026",
      "Avisar até 30/12/2026",
    ]);
    expect(within(rowOf("Palmares")).getByRole("rowheader")).toHaveTextContent(
      /^Serviços Elétricos Palmares LtdaC0107/,
    );
  });

  it("repeats number, end, notice and deadline under the customer for narrow screens", () => {
    renderTable(sixContracts);

    expect(
      within(rowOf("Palmares")).getByText(
        "CF-2026-005 · Fim 28/02/2027 · Aviso prévio 60 dias · Data limite 30/12/2026",
      ),
    ).toBeInTheDocument();
  });

  it("shows the customer code in place of a missing name", () => {
    renderTable([{ ...palmares, customerName: null }]);

    expect(screen.getByRole("rowheader")).toHaveTextContent(/^C0107/);
  });

  it("shows the customer code in place of a blank name", () => {
    renderTable([{ ...palmares, customerName: "   " }]);

    // In the name's place and on the code line, as with a missing name.
    expect(
      within(screen.getByRole("rowheader")).getAllByText("C0107"),
    ).toHaveLength(2);
  });

  it("shows the renewed period with the new end and deadline", () => {
    renderTable([palmaresRenewed]);

    const cells = within(rows()[0]!).getAllByRole("cell");
    expect(cells.map((cell) => cell.textContent)).toEqual([
      "CF-2026-005",
      "29/02/2028",
      "60 dias",
      "31/12/2027",
      "Renovado automaticamenteNovo período: 01/03/2027 a 29/02/2028",
    ]);
  });

  it("shows 1 aditivo under the Surubim number and opens it", async () => {
    const { onOpenAmendments } = renderTable(sixContracts);

    const surubimRow = rowOf("Surubim");
    const numberCell = within(surubimRow).getAllByRole("cell")[0]!;
    expect(numberCell).toHaveTextContent(/^CF-2025-0161 aditivo/);

    // One under the number (wide) and one under the customer (narrow).
    const buttons = within(surubimRow).getAllByRole("button", {
      name: "1 aditivo do contrato CF-2025-016",
    });
    expect(buttons).toHaveLength(2);

    for (const button of buttons) {
      await userEvent.click(button);
    }
    expect(onOpenAmendments).toHaveBeenCalledTimes(2);
    expect(onOpenAmendments).toHaveBeenCalledWith(surubim);
  });

  it("counts two amendments in the plural", () => {
    renderTable([
      {
        ...surubim,
        amendments: [
          { number: 1, signedAt: "2026-11-03" },
          { number: 2, signedAt: null },
        ],
      },
    ]);

    expect(
      screen.getAllByRole("button", {
        name: "2 aditivos do contrato CF-2025-016",
      }),
    ).toHaveLength(2);
  });

  it("shows nothing about amendments for a contract without them", () => {
    renderTable([palmares]);

    expect(screen.queryByText(/aditivo/)).not.toBeInTheDocument();
    expect(within(rows()[0]!).getAllByRole("cell")[0]).toHaveTextContent(
      /^CF-2026-005$/,
    );
  });

  it("offers no way to create or edit a contract", () => {
    renderTable(sixContracts);

    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    // Only the amendment buttons of Surubim (wide and narrow).
    expect(screen.getAllByRole("button")).toEqual(
      screen.getAllByRole("button", { name: /^\d+ aditivos? do contrato / }),
    );
  });

  it("marks the table busy with placeholder rows while loading", () => {
    renderTable([], { loading: true });

    expect(screen.getByRole("table")).toHaveAttribute("aria-busy", "true");
    expect(rows().length).toBeGreaterThan(0);
  });

  it("shows the card's empty state", () => {
    renderTable([]);

    expect(screen.getByText("Nenhum contrato salvo")).toBeInTheDocument();
    expect(
      screen.getByText("Os contratos entram pela triagem de documentos."),
    ).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });
});
