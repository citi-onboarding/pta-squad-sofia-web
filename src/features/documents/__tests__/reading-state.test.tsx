import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ApiError } from "@/shared/lib/api/errors";

import { ReadingState } from "../components/reading-state";

import { problem } from "./document-fixtures";

function refusal(status: number, code?: string) {
  return new ApiError("failed", {
    status,
    url: "http://localhost:3001/api/v1/documents",
    body: problem(status, code),
  });
}

describe("ReadingState", () => {
  it("shows the reading message while the upload runs", () => {
    render(<ReadingState isReading />);

    expect(screen.getByRole("status")).toHaveTextContent("Lendo o documento…");
  });

  it.each([
    [413, "file_too_large", "O arquivo passa de 10 MB."],
    [415, "unsupported_media_type", "Só aceitamos PDF, JPG ou PNG."],
    [429, "daily_upload_limit", "Você atingiu o limite de envios de hoje."],
    [
      503,
      "document_reading_unavailable",
      "A leitura do documento está temporariamente indisponível. Reenvie o mesmo arquivo.",
    ],
  ])("shows %i %s with the card's text", (status, code, message) => {
    render(<ReadingState error={refusal(status, code)} />);

    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("Não foi possível enviar o documento");
    expect(alert).toHaveTextContent(message);
    expect(alert).not.toHaveTextContent("English");
  });

  it("asks to try again for an unknown failure", () => {
    render(<ReadingState error={new TypeError("Failed to fetch")} />);

    expect(screen.getByRole("alert")).toHaveTextContent("Tente de novo.");
  });

  it("shows the unreadable message", () => {
    render(<ReadingState unreadable />);

    expect(screen.getByText("Não foi possível ler este arquivo")).toBeVisible();
  });

  it("shows nothing when idle", () => {
    const { container } = render(<ReadingState />);

    expect(container).toBeEmptyDOMElement();
  });
});
