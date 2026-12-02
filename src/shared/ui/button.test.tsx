import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { Button } from "./button";

describe("Button", () => {
  it("runs its action on click, Enter, and Space", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Salvar</Button>);

    await user.click(screen.getByRole("button", { name: "Salvar" }));
    await user.keyboard("{Enter}");
    await user.keyboard(" ");

    expect(onClick).toHaveBeenCalledTimes(3);
  });

  it("does not submit a form unless asked", () => {
    const onSubmit = vi.fn((event: { preventDefault: () => void }) =>
      event.preventDefault(),
    );
    const { rerender } = render(
      <form onSubmit={onSubmit}>
        <Button>Entrar</Button>
      </form>,
    );
    fireEvent.click(screen.getByRole("button"));
    expect(onSubmit).not.toHaveBeenCalled();

    rerender(
      <form onSubmit={onSubmit}>
        <Button type="submit">Entrar</Button>
      </form>,
    );
    fireEvent.click(screen.getByRole("button"));
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it("does nothing while loading and says what is happening", () => {
    const onClick = vi.fn();
    const onSubmit = vi.fn();
    render(
      <form onSubmit={onSubmit}>
        <Button type="submit" loading onClick={onClick}>
          Enviando ao ERP…
        </Button>
      </form>,
    );
    const button = screen.getByRole("button", { name: "Enviando ao ERP…" });

    fireEvent.click(button);

    expect(onClick).not.toHaveBeenCalled();
    expect(onSubmit).not.toHaveBeenCalled();
    expect(button).toHaveAttribute("aria-busy", "true");
    expect(button).toHaveAttribute("aria-disabled", "true");
  });

  it("keeps the focus when it starts loading", () => {
    const { rerender } = render(<Button>Enviar</Button>);
    screen.getByRole("button").focus();

    rerender(<Button loading>Enviando ao ERP…</Button>);

    expect(screen.getByRole("button")).toHaveFocus();
  });

  it("shows and announces the reason it is disabled, without running", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    const onSubmit = vi.fn();
    render(
      <form onSubmit={onSubmit}>
        <Button
          type="submit"
          disabled
          disabledReason="Revise 2 linhas para liberar"
          onClick={onClick}
        >
          Enviar
        </Button>
      </form>,
    );
    const button = screen.getByRole("button", { name: "Enviar" });

    await user.tab();
    expect(button).toHaveFocus();
    await user.keyboard("{Enter}");
    await user.click(button);

    expect(onClick).not.toHaveBeenCalled();
    expect(onSubmit).not.toHaveBeenCalled();
    expect(button).toHaveAttribute("aria-disabled", "true");
    expect(button).toHaveAccessibleDescription("Revise 2 linhas para liberar");
    expect(screen.getByText("Revise 2 linhas para liberar")).toBeVisible();
  });

  it("is a plain disabled button without a reason", () => {
    const onClick = vi.fn();
    render(
      <Button disabled onClick={onClick}>
        Enviar
      </Button>,
    );

    fireEvent.click(screen.getByRole("button"));

    expect(screen.getByRole("button")).toBeDisabled();
    expect(onClick).not.toHaveBeenCalled();
  });

  it("hides the reason while the button is enabled", () => {
    render(<Button disabledReason="Revise 2 linhas">Enviar</Button>);

    expect(screen.getByRole("button")).toBeEnabled();
    expect(screen.queryByText("Revise 2 linhas")).not.toBeInTheDocument();
  });

  it("keeps the description given by the screen", () => {
    render(
      <>
        <p id="note">Aviso da tela</p>
        <Button disabled disabledReason="Motivo" aria-describedby="note">
          Enviar
        </Button>
      </>,
    );

    expect(screen.getByRole("button")).toHaveAccessibleDescription(
      "Aviso da tela Motivo",
    );
  });
});
