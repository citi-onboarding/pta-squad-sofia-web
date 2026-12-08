import { ApiError } from "@/shared/lib/api/errors";

// The card's text for each API code; the English detail is never shown.
const MESSAGES: Record<string, string> = {
  daily_upload_limit: "Você atingiu o limite de envios de hoje.",
  file_too_large: "O arquivo passa de 10 MB.",
  unsupported_media_type: "Só aceitamos PDF, JPG ou PNG.",
  pdf_cannot_open:
    "Não conseguimos abrir este PDF. Ele pode estar corrompido ou protegido por senha.",
  pdf_page_limit_exceeded: "O PDF passa de 10 páginas.",
  image_cannot_open:
    "Não conseguimos abrir esta imagem. Ela pode estar corrompida ou em um formato de imagem não compatível.",
  image_dimensions_exceeded:
    "A imagem excede o limite de dimensões ou de pixels.",
  document_reading_in_progress:
    "A leitura deste documento está em andamento ou bloqueada. Tente novamente mais tarde.",
  document_reading_unavailable:
    "A leitura do documento está temporariamente indisponível. Reenvie o mesmo arquivo.",
};

// The task owner's text where the card has none (2026-12-07).
export const UNKNOWN_FAILURE_MESSAGE = "Tente de novo.";

export function documentErrorCode(error: unknown): string | undefined {
  if (!(error instanceof ApiError)) return undefined;
  const { body } = error;
  return body !== null &&
    typeof body === "object" &&
    "code" in body &&
    typeof body.code === "string"
    ? body.code
    : undefined;
}

export function documentErrorMessage(error: unknown): string {
  const code = documentErrorCode(error);
  return (
    (code === undefined ? undefined : MESSAGES[code]) ?? UNKNOWN_FAILURE_MESSAGE
  );
}

// The OCR was busy or the read failed for a moment; nothing was kept.
export function isTemporaryReadingFailure(error: unknown): boolean {
  return documentErrorCode(error) === "document_reading_unavailable";
}
