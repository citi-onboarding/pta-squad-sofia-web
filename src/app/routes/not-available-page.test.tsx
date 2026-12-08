import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";

import { NotAvailablePage } from "./not-available-page";

describe("NotAvailablePage", () => {
  it("labels the page that is not available yet", () => {
    render(
      <MemoryRouter>
        <NotAvailablePage />
      </MemoryRouter>,
    );

    expect(screen.getByText("Em breve")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", {
        name: "Esta página ainda não está disponível",
      }),
    ).toBeInTheDocument();
  });

  it("offers the way back to the home", () => {
    render(
      <MemoryRouter>
        <NotAvailablePage />
      </MemoryRouter>,
    );

    expect(
      screen.getByRole("link", { name: "Voltar para a tela inicial" }),
    ).toHaveAttribute("href", "/");
  });
});
