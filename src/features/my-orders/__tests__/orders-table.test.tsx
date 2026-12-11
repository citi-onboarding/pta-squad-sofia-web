import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { OrdersTable } from "../components/orders-table";
import type { OrdersTableProps } from "../components/orders-table";
import type { ListedOrder } from "../types/my-orders";

import {
  asFinance,
  asManager,
  asPatricia,
  draftForSurubim,
  draftOfRui,
  sentToMaracatu,
} from "./my-orders-fixtures";

// S3-15: the all-sellers view shows who owns each order; only the owner
// continues a draft.
function show(orders: ListedOrder[], props: Partial<OrdersTableProps> = {}) {
  render(
    <OrdersTable
      orders={orders}
      loading={false}
      page={1}
      pageCount={1}
      emptyAction={null}
      onOpen={vi.fn()}
      onContinue={vi.fn()}
      onPageChange={vi.fn()}
      {...props}
    />,
  );
}

const rowOf = (customer: string) =>
  screen.getByRole("row", { name: new RegExp(customer) });
const sellerHeader = () =>
  screen.queryByRole("columnheader", { name: "Vendedor" });

describe("OrdersTable", () => {
  it("Todos os vendedores: shows the seller of each order", () => {
    show([sentToMaracatu, draftOfRui], { viewer: asManager, scope: "all" });

    expect(sellerHeader()).toBeInTheDocument();
    expect(rowOf("Armazém Caruaru")).toHaveTextContent("Rui Barros");
    expect(rowOf("Construtora Maracatu")).toHaveTextContent("Patrícia Lima");
  });

  it("Os meus: no seller column", () => {
    show([sentToMaracatu], { viewer: asManager, scope: "mine" });

    expect(sellerHeader()).toBeNull();
  });

  it("Vendedor: never sees the seller column", () => {
    show([sentToMaracatu, draftForSurubim], { viewer: asPatricia });

    expect(sellerHeader()).toBeNull();
    expect(screen.queryByText("Patrícia Lima")).toBeNull();
  });

  it("Continuar: the owner continues a draft", () => {
    show([draftForSurubim], { viewer: asPatricia });

    expect(
      within(rowOf("Comercial Surubim")).getAllByRole("button", {
        name: "Continuar",
      }).length,
    ).toBeGreaterThan(0);
  });

  it.each([
    ["the manager", asManager],
    ["finance", asFinance],
  ])(
    "Continuar: %s does not continue another seller's draft",
    (_who, viewer) => {
      show([draftOfRui], { viewer, scope: "all" });

      expect(
        within(rowOf("Armazém Caruaru")).queryByRole("button", {
          name: "Continuar",
        }),
      ).toBeNull();
    },
  );

  it("Todos os vendedores: an empty answer says nothing was found", () => {
    show([], { viewer: asManager, scope: "all" });

    expect(screen.getByText("Nenhum pedido encontrado")).toBeInTheDocument();
  });
});
