import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { EmptyState } from "./empty-state";

describe("EmptyState", () => {
  it("shows the title, the sentence, and the action, without illustration", () => {
    const { container } = render(
      <EmptyState
        title="Nenhum pedido ainda"
        description="Os pedidos que você enviar aparecem aqui."
        action={<button>Novo pedido</button>}
      />,
    );

    expect(screen.getByText("Nenhum pedido ainda")).toBeInTheDocument();
    expect(
      screen.getByText("Os pedidos que você enviar aparecem aqui."),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Novo pedido" }),
    ).toBeInTheDocument();
    expect(container.querySelector("svg, img")).toBeNull();
  });

  it("leaves no empty element without an action", () => {
    const { container } = render(
      <EmptyState title="Nada aqui" description="Volte depois." />,
    );

    expect(screen.getByText("Nada aqui")).toBeInTheDocument();
    expect(container.querySelectorAll(":empty")).toHaveLength(0);
  });
});
