import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { TriageLayout } from "../components/triage-layout";

describe("TriageLayout", () => {
  it("shows the default result text beside the original", () => {
    render(<TriageLayout preview={<p>original</p>} />);

    const result = screen.getByRole("region", { name: "Resultado" });
    expect(result).toHaveTextContent("A leitura do documento aparece aqui");
    expect(
      within(
        screen.getByRole("region", { name: "Documento enviado" }),
      ).getByText("original"),
    ).toBeVisible();
  });

  it("shows the content supplied in resultSlot instead of the default", () => {
    render(
      <TriageLayout
        preview={<p>original</p>}
        resultSlot={<p>Resultado da S3-02b</p>}
      />,
    );

    const result = screen.getByRole("region", { name: "Resultado" });
    expect(result).toHaveTextContent("Resultado da S3-02b");
    expect(result).not.toHaveTextContent("A leitura do documento aparece aqui");
  });

  it("puts the original first, on the left from tablet width", () => {
    render(<TriageLayout preview={<p>original</p>} />);

    const [first, second] = screen.getAllByRole("region");
    expect(first).toHaveAccessibleName("Documento enviado");
    expect(second).toHaveAccessibleName("Resultado");
  });
});
