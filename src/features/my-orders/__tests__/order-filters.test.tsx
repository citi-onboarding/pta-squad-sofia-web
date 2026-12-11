import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { OrderFilters } from "../components/order-filters";
import type { OrderFiltersProps } from "../components/order-filters";

import {
  RUI_ID,
  asFinance,
  asManager,
  asPatricia,
  patricia,
  rui,
} from "./my-orders-fixtures";

// S3-15: the manager and finance choose between every seller and their own.
function show(props: Partial<OrderFiltersProps> = {}) {
  const handlers = {
    onCustomerChange: vi.fn(),
    onStatusChange: vi.fn(),
    onScopeChange: vi.fn(),
    onSellerChange: vi.fn(),
    onFromChange: vi.fn(),
    onToChange: vi.fn(),
  };
  render(<OrderFilters {...handlers} {...props} />);
  return { ...handlers, user: userEvent.setup() };
}

const viewGroup = () => screen.queryByRole("group", { name: "Visão" });

describe("OrderFilters", () => {
  it("Vendedor: offers no view, no seller, and no period", () => {
    show({ viewer: asPatricia, sellers: [patricia, rui] });

    expect(viewGroup()).toBeNull();
    expect(screen.queryByLabelText("Vendedor")).toBeNull();
    expect(screen.queryByLabelText("De")).toBeNull();
    expect(screen.queryByLabelText("Até")).toBeNull();
    expect(screen.getByLabelText("Cliente")).toBeInTheDocument();
    expect(screen.getByLabelText("Status")).toBeInTheDocument();
  });

  it("without a viewer behaves as before: no view to choose", () => {
    show();

    expect(viewGroup()).toBeNull();
  });

  it.each([
    ["the manager", asManager],
    ["finance", asFinance],
  ])("Visão: %s starts on every seller", (_who, viewer) => {
    show({ viewer, sellers: [patricia, rui] });

    expect(viewGroup()).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Todos os vendedores" }),
    ).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Os meus" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
  });

  it("Visão: choosing their own asks for it", async () => {
    const { onScopeChange, user } = show({
      viewer: asManager,
      sellers: [patricia, rui],
    });

    await user.click(screen.getByRole("button", { name: "Os meus" }));

    expect(onScopeChange).toHaveBeenCalledWith("mine");
  });

  it("Todos os vendedores: filters by seller and by period", async () => {
    const { onSellerChange, onFromChange, onToChange, user } = show({
      viewer: asManager,
      sellers: [patricia, rui],
    });

    const seller = screen.getByLabelText("Vendedor");
    expect(
      [...seller.querySelectorAll("option")].map((option) => option.text),
    ).toEqual(["Todos os vendedores", "Patrícia Lima", "Rui Barros"]);

    await user.selectOptions(seller, RUI_ID);
    expect(onSellerChange).toHaveBeenLastCalledWith(RUI_ID);

    await user.type(screen.getByLabelText("De"), "2026-12-01");
    expect(onFromChange).toHaveBeenLastCalledWith("2026-12-01");

    await user.type(screen.getByLabelText("Até"), "2026-12-10");
    expect(onToChange).toHaveBeenLastCalledWith("2026-12-10");
  });

  it("Todos os vendedores: going back to every seller clears the filter", async () => {
    const { onSellerChange, user } = show({
      viewer: asManager,
      sellers: [patricia, rui],
      sellerId: RUI_ID,
    });

    await user.selectOptions(screen.getByLabelText("Vendedor"), "");

    expect(onSellerChange).toHaveBeenLastCalledWith(undefined);
  });

  it("Os meus: the seller and the period go away", () => {
    show({ viewer: asManager, scope: "mine", sellers: [patricia, rui] });

    expect(screen.getByRole("button", { name: "Os meus" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.queryByLabelText("Vendedor")).toBeNull();
    expect(screen.queryByLabelText("De")).toBeNull();
  });

  it("says when the sellers are still coming", () => {
    show({ viewer: asManager });

    const seller = screen.getByLabelText("Vendedor");
    expect(seller).toBeDisabled();
    expect(seller).toHaveTextContent("Carregando vendedores");
  });

  it("says when the sellers could not come, and keeps the other filters", () => {
    show({ viewer: asManager, sellersFailed: true });

    expect(
      screen.getByText("Não foi possível carregar os vendedores."),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("De")).toBeEnabled();
  });

  it("Visão: without onScopeChange the page keeps every seller and offers no toggle", () => {
    render(
      <OrderFilters
        viewer={asManager}
        sellers={[patricia, rui]}
        onCustomerChange={vi.fn()}
        onStatusChange={vi.fn()}
        onSellerChange={vi.fn()}
      />,
    );

    expect(viewGroup()).toBeNull();
    expect(screen.getByLabelText("Vendedor")).toBeInTheDocument();
    expect(screen.getByLabelText("De")).toBeInTheDocument();
  });
});
