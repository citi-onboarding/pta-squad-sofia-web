import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { DataTable } from "./data-table";
import type { DataTableColumn, DataTableProps } from "./data-table";

type Order = { id: string; customer: string; total: string };

const COLUMNS: DataTableColumn<Order>[] = [
  { key: "customer", header: "Cliente", render: (row) => row.customer },
  { key: "city", header: "Cidade", render: () => "Recife", secondary: true },
  { key: "total", header: "Total", render: (row) => row.total, align: "right" },
];

function orders(count: number): Order[] {
  return Array.from({ length: count }, (_, index) => ({
    id: `p${index + 1}`,
    customer: `Cliente ${index + 1}`,
    total: `R$ ${index + 1},00`,
  }));
}

function renderTable(props: Partial<DataTableProps<Order>> = {}) {
  return render(
    <DataTable
      caption="Pedidos"
      columns={COLUMNS}
      rows={orders(2)}
      getRowKey={(row) => row.id}
      emptyState={{
        title: "Nenhum pedido",
        description: "Os pedidos aparecem aqui.",
      }}
      {...props}
    />,
  );
}

function bodyRows() {
  return screen.getAllByRole("row").slice(1);
}

describe("DataTable", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("is a table with a name, headers, and one row per item", () => {
    renderTable();

    expect(screen.getByRole("table", { name: "Pedidos" })).toBeInTheDocument();
    expect(
      screen.getAllByRole("columnheader").map((header) => header.textContent),
    ).toEqual(["Cliente", "Cidade", "Total"]);
    expect(bodyRows()).toHaveLength(2);
    expect(
      within(bodyRows()[0] as HTMLElement).getByRole("rowheader"),
    ).toHaveTextContent("Cliente 1");
  });

  it("aligns value columns to the right with figures of the same width", () => {
    renderTable();

    expect(screen.getByText("R$ 1,00").closest("td")).toHaveClass(
      "text-right",
      "tabular-nums",
    );
    expect(screen.getByRole("columnheader", { name: "Total" })).toHaveClass(
      "text-right",
    );
    expect(screen.getByText("Cliente 1").closest("th")).toHaveClass(
      "text-left",
    );
  });

  it("shows the first 50 of 51 rows and asks to refine", () => {
    renderTable({ rows: orders(51) });

    expect(bodyRows()).toHaveLength(50);
    expect(screen.queryByText("Cliente 51")).not.toBeInTheDocument();
    expect(
      screen.getByText(/Mostrando 50 de 51\. Refine a busca/),
    ).toBeInTheDocument();
  });

  it("does not ask to refine with exactly 50 rows", () => {
    renderTable({ rows: orders(50) });

    expect(bodyRows()).toHaveLength(50);
    expect(screen.queryByText(/Refine a busca/)).not.toBeInTheDocument();
  });

  it("shows the empty state with the given text", () => {
    renderTable({ rows: [] });

    expect(screen.getByText("Nenhum pedido")).toBeInTheDocument();
    expect(screen.getByText("Os pedidos aparecem aqui.")).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });

  it("shows gray blocks instead of rows or the empty state while loading", () => {
    const { container } = renderTable({ rows: [], loading: true });

    expect(screen.getByRole("table", { name: "Pedidos" })).toHaveAttribute(
      "aria-busy",
      "true",
    );
    expect(
      container.querySelectorAll('tbody [aria-hidden="true"]').length,
    ).toBeGreaterThanOrEqual(COLUMNS.length);
    expect(screen.queryByText("Nenhum pedido")).not.toBeInTheDocument();
  });

  it("does not show old rows while loading", () => {
    renderTable({ loading: true });

    expect(screen.getByRole("table")).toBeInTheDocument();
    expect(screen.queryByText("Cliente 1")).not.toBeInTheDocument();
  });

  it("opens the row by click anywhere on it, once", () => {
    const onRowClick = vi.fn();
    const rows = orders(2);
    renderTable({ rows, onRowClick });

    fireEvent.click(screen.getByText("R$ 2,00"));
    expect(onRowClick).toHaveBeenCalledTimes(1);
    expect(onRowClick).toHaveBeenLastCalledWith(rows[1]);

    fireEvent.click(screen.getByText("Cliente 1"));
    expect(onRowClick).toHaveBeenCalledTimes(2);
    expect(onRowClick).toHaveBeenLastCalledWith(rows[0]);
  });

  it("opens the row with Enter, once", async () => {
    const user = userEvent.setup();
    const onRowClick = vi.fn();
    const rows = orders(2);
    renderTable({ rows, onRowClick });

    await user.tab();
    await user.tab();
    await user.keyboard("{Enter}");

    expect(onRowClick).toHaveBeenCalledTimes(1);
    expect(onRowClick).toHaveBeenCalledWith(rows[1]);
  });

  it("does not open the row when the click is on a control inside it", () => {
    const onRowClick = vi.fn();
    const onAction = vi.fn();
    renderTable({
      onRowClick,
      columns: [
        ...COLUMNS,
        {
          key: "action",
          header: "Ação",
          render: (row) => (
            <button onClick={onAction}>Decidir {row.customer}</button>
          ),
        },
      ],
    });

    fireEvent.click(screen.getByRole("button", { name: "Decidir Cliente 1" }));

    expect(onAction).toHaveBeenCalledTimes(1);
    expect(onRowClick).not.toHaveBeenCalled();
  });

  it("draws a column's after content in the first cell, after the row button", () => {
    const onRowClick = vi.fn();
    const onAction = vi.fn();
    const [customer, ...rest] = COLUMNS;
    renderTable({
      onRowClick,
      columns: [
        {
          ...customer!,
          after: (row) => (
            <button onClick={onAction}>Continuar {row.customer}</button>
          ),
        },
        ...rest,
      ],
    });

    const after = screen.getByRole("button", { name: "Continuar Cliente 1" });
    const rowButton = screen.getByRole("button", { name: "Cliente 1" });
    expect(rowButton).not.toContainElement(after);
    expect(rowButton.closest("th")).toContainElement(after);

    fireEvent.click(after);

    expect(onAction).toHaveBeenCalledTimes(1);
    expect(onRowClick).not.toHaveBeenCalled();
  });

  it("does not open the row from other focusable elements inside it", async () => {
    const user = userEvent.setup();
    const onRowClick = vi.fn();
    const onMenu = vi.fn();
    renderTable({
      onRowClick,
      columns: [
        ...COLUMNS,
        {
          key: "more",
          header: "Mais",
          render: (row) => (
            <>
              <span role="button" tabIndex={0} onClick={onMenu}>
                Menu {row.customer}
              </span>
              <details>
                <summary>Itens {row.customer}</summary>
                Cabo
              </details>
            </>
          ),
        },
      ],
    });

    await user.click(screen.getByRole("button", { name: "Menu Cliente 1" }));
    await user.click(screen.getByText("Itens Cliente 1"));

    expect(onMenu).toHaveBeenCalledTimes(1);
    expect(onRowClick).not.toHaveBeenCalled();
  });

  it("opens the row once on a double click", async () => {
    const user = userEvent.setup();
    const onRowClick = vi.fn();
    renderTable({ onRowClick });

    await user.dblClick(screen.getByText("R$ 1,00"));
    await user.dblClick(screen.getByRole("button", { name: "Cliente 2" }));

    expect(onRowClick).toHaveBeenCalledTimes(2);
  });

  it("opens the row once while Enter is held", async () => {
    const user = userEvent.setup();
    const onRowClick = vi.fn();
    renderTable({ onRowClick });

    screen.getByRole("button", { name: "Cliente 1" }).focus();
    await user.keyboard("{Enter>3/}");

    expect(onRowClick).toHaveBeenCalledTimes(1);
  });

  it("never hides the first column", () => {
    const [customer, ...rest] = COLUMNS;
    renderTable({
      onRowClick: vi.fn(),
      columns: [{ ...customer!, secondary: true }, ...rest],
    });

    expect(
      screen.getByRole("columnheader", { name: "Cliente" }),
    ).not.toHaveClass("max-desktop-sm:hidden");
    expect(
      screen.getByRole("button", { name: "Cliente 1" }).closest("th"),
    ).not.toHaveClass("max-desktop-sm:hidden");
  });

  it("does not open the row when the person is selecting its text", () => {
    const onRowClick = vi.fn();
    renderTable({ onRowClick });
    vi.spyOn(window, "getSelection").mockReturnValue({
      toString: () => "R$ 1,00",
    } as Selection);

    fireEvent.click(screen.getByText("R$ 1,00"));

    expect(onRowClick).not.toHaveBeenCalled();
  });

  it("has nothing to focus when rows do not open", () => {
    renderTable();

    expect(bodyRows()).toHaveLength(2);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  // The hidden column is the last one, so the last shown column is "Total".
  const LAST_HIDDEN: DataTableColumn<Order>[] = [
    COLUMNS[0]!,
    COLUMNS[2]!,
    COLUMNS[1]!,
  ];

  it("keeps the space after the last shown column on narrow screens by default", () => {
    renderTable({ columns: LAST_HIDDEN });

    expect(screen.getByRole("columnheader", { name: "Total" })).not.toHaveClass(
      "max-desktop-sm:pr-0",
    );
    expect(screen.getByText("R$ 1,00").closest("td")).not.toHaveClass(
      "max-desktop-sm:pr-0",
    );
  });

  it("drops the space after the last shown column on narrow screens when asked", () => {
    renderTable({ columns: LAST_HIDDEN, flushEndWhenNarrow: true });

    expect(screen.getByRole("columnheader", { name: "Total" })).toHaveClass(
      "max-desktop-sm:pr-0",
    );
    expect(screen.getByText("R$ 1,00").closest("td")).toHaveClass(
      "max-desktop-sm:pr-0",
    );
    expect(
      screen.getByRole("columnheader", { name: "Cliente" }),
    ).not.toHaveClass("max-desktop-sm:pr-0");
  });

  it("hides secondary columns on narrow screens", () => {
    renderTable();

    expect(screen.getByRole("columnheader", { name: "Cidade" })).toHaveClass(
      "max-desktop-sm:hidden",
    );
    expect(screen.getAllByText("Recife")[0]?.closest("td")).toHaveClass(
      "max-desktop-sm:hidden",
    );
  });
});
