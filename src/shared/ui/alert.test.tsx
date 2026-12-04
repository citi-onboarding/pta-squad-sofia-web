import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Alert } from "./alert";

describe("Alert", () => {
  it.each([
    ["attention", "status"],
    ["error", "alert"],
    ["ok", "status"],
    ["info", "status"],
  ] as const)("announces the %s tone as %s", (tone, role) => {
    render(
      <Alert tone={tone} title="Título">
        Uma frase.
      </Alert>,
    );
    const alert = screen.getByRole(role);

    expect(within(alert).getByText("Título")).toBeInTheDocument();
    expect(within(alert).getByText("Uma frase.")).toBeInTheDocument();
    expect(alert.querySelectorAll('svg[aria-hidden="true"]')).toHaveLength(1);
  });

  it("draws the icon of its tone unless another is asked", () => {
    const { rerender } = render(
      <Alert tone="info" title="Título">
        {null}
      </Alert>,
    );
    expect(screen.getByRole("status").querySelector("svg")).toHaveAttribute(
      "data-icon",
      "info",
    );

    rerender(
      <Alert tone="info" icon="clock" title="Título">
        {null}
      </Alert>,
    );

    expect(screen.getByRole("status").querySelector("svg")).toHaveAttribute(
      "data-icon",
      "clock",
    );
    // The drawing changed with the name.
    expect(screen.getByRole("status").querySelector("path")).toHaveAttribute(
      "d",
      "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM12 6v6l4 2",
    );
  });

  it("keeps the action inside the alert", () => {
    render(
      <Alert
        tone="error"
        title="O ERP não respondeu"
        actions={<button>Tentar de novo</button>}
      >
        O rascunho está salvo.
      </Alert>,
    );

    expect(
      within(screen.getByRole("alert")).getByRole("button", {
        name: "Tentar de novo",
      }),
    ).toBeInTheDocument();
  });

  it("adds no heading to the page", () => {
    render(
      <Alert tone="info" title="Título">
        Uma frase.
      </Alert>,
    );

    expect(screen.getByText("Título")).toBeInTheDocument();
    expect(screen.queryByRole("heading")).not.toBeInTheDocument();
  });
});
