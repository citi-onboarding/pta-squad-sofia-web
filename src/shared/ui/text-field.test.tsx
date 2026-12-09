import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { TextField } from "./text-field";

describe("TextField", () => {
  it("has a visible label linked to the field", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<TextField label="E-mail" name="email" onChange={onChange} />);
    const field = screen.getByLabelText("E-mail");

    await user.click(screen.getByText("E-mail"));
    expect(field).toHaveFocus();
    await user.keyboard("ana");

    expect(field).toHaveValue("ana");
    expect(onChange).toHaveBeenCalledTimes(3);
  });

  it("announces the help text with the field", () => {
    render(<TextField label="Senha" helpText="10 caracteres ou mais" />);

    expect(screen.getByLabelText("Senha")).toHaveAccessibleDescription(
      "10 caracteres ou mais",
    );
    expect(screen.getByLabelText("Senha")).not.toBeInvalid();
  });

  it("announces the help text and the error, and is invalid", () => {
    render(
      <TextField
        label="E-mail"
        helpText="Use o e-mail da empresa"
        error="Informe um e-mail válido"
      />,
    );
    const field = screen.getByLabelText("E-mail");

    expect(field).toBeInvalid();
    expect(field).toHaveAccessibleDescription(
      "Use o e-mail da empresa Informe um e-mail válido",
    );
  });

  it("announces an error that appears later", () => {
    const { rerender } = render(<TextField label="E-mail" />);
    const region = screen
      .getByLabelText("E-mail")
      .parentElement?.querySelector('[aria-live="polite"]');
    expect(region).toBeEmptyDOMElement();

    rerender(<TextField label="E-mail" error="Informe um e-mail válido" />);

    expect(region).toHaveTextContent("Informe um e-mail válido");
  });

  it("has no description without help text or error", () => {
    render(<TextField label="Nome" />);

    expect(screen.getByLabelText("Nome")).not.toHaveAttribute(
      "aria-describedby",
    );
  });

  it("keeps two fields with the same label apart", () => {
    render(
      <>
        <TextField label="Nome" error="Erro A" />
        <TextField label="Nome" error="Erro B" />
      </>,
    );
    const [first, second] = screen.getAllByLabelText("Nome");

    expect(first).toHaveAccessibleDescription("Erro A");
    expect(second).toHaveAccessibleDescription("Erro B");
  });

  it("keeps the id and the description given by the screen", () => {
    render(
      <>
        <p id="note">Nota da tela</p>
        <TextField
          id="email"
          label="E-mail"
          helpText="Ajuda"
          aria-describedby="note"
        />
      </>,
    );

    expect(screen.getByLabelText("E-mail")).toHaveAttribute("id", "email");
    expect(screen.getByLabelText("E-mail")).toHaveAccessibleDescription(
      "Nota da tela Ajuda",
    );
  });

  it("keeps an action inside the field, after it in the keyboard order", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(
      <TextField
        label="Senha"
        action={<button onClick={onClick}>Mostrar</button>}
      />,
    );
    const field = screen.getByLabelText("Senha");

    field.focus();
    await user.tab();
    await user.keyboard("{Enter}");

    expect(onClick).toHaveBeenCalledTimes(1);
    expect(field.parentElement).toContainElement(
      screen.getByRole("button", { name: "Mostrar" }),
    );
  });
});
