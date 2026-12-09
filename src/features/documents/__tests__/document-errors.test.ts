import { describe, expect, it } from "vitest";

import { ApiError } from "@/shared/lib/api/errors";

import {
  documentErrorMessage,
  isTemporaryReadingFailure,
  UNKNOWN_FAILURE_MESSAGE,
} from "../api/document-errors";

import { problem } from "./document-fixtures";

function apiError(status: number, code?: string) {
  return new ApiError("failed", {
    status,
    url: "http://localhost:3001/api/v1/documents",
    body: problem(status, code),
  });
}

describe("documentErrorMessage", () => {
  it.each([
    [429, "daily_upload_limit", "Você atingiu o limite de envios de hoje."],
    [413, "file_too_large", "O arquivo passa de 10 MB."],
    [415, "unsupported_media_type", "Só aceitamos PDF, JPG ou PNG."],
    [
      422,
      "pdf_cannot_open",
      "Não conseguimos abrir este PDF. Ele pode estar corrompido ou protegido por senha.",
    ],
    [422, "pdf_page_limit_exceeded", "O PDF passa de 10 páginas."],
    [
      422,
      "image_cannot_open",
      "Não conseguimos abrir esta imagem. Ela pode estar corrompida ou em um formato de imagem não compatível.",
    ],
    [
      422,
      "image_dimensions_exceeded",
      "A imagem excede o limite de dimensões ou de pixels.",
    ],
    [
      409,
      "document_reading_in_progress",
      "A leitura deste documento está em andamento ou bloqueada. Tente novamente mais tarde.",
    ],
    [
      503,
      "document_reading_unavailable",
      "A leitura do documento está temporariamente indisponível. Reenvie o mesmo arquivo.",
    ],
  ])("maps %i %s to the card's text", (status, code, message) => {
    expect(documentErrorMessage(apiError(status, code))).toBe(message);
  });

  it.each([
    ["an unknown code", apiError(422, "something_new")],
    ["a 400 invalid multipart", apiError(400, "invalid_multipart")],
    ["a 500 without code", apiError(500)],
    ["a network failure", new TypeError("Failed to fetch")],
    ["a deadline", new DOMException("timed out", "TimeoutError")],
  ])("falls back to try again for %s", (_label, error) => {
    expect(documentErrorMessage(error)).toBe(UNKNOWN_FAILURE_MESSAGE);
    expect(UNKNOWN_FAILURE_MESSAGE).toBe("Tente de novo.");
  });

  it("never shows the English detail", () => {
    expect(
      documentErrorMessage(apiError(415, "unsupported_media_type")),
    ).not.toContain("English");
  });
});

describe("isTemporaryReadingFailure", () => {
  it("is true only for the 503 reading code", () => {
    expect(
      isTemporaryReadingFailure(apiError(503, "document_reading_unavailable")),
    ).toBe(true);
    expect(isTemporaryReadingFailure(apiError(503))).toBe(false);
    expect(
      isTemporaryReadingFailure(apiError(409, "document_reading_in_progress")),
    ).toBe(false);
    expect(isTemporaryReadingFailure(new TypeError("Failed to fetch"))).toBe(
      false,
    );
  });
});
