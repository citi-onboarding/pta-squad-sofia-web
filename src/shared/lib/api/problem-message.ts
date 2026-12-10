import { ApiError } from "@/shared/lib/api/errors";

// The API answers a refused change with a problem whose `detail` is a sentence
// for the administrator (400 and 409). Anything else gets the fallback.
export function problemMessage(error: unknown, fallback: string): string {
  const sentences = validationSentences(error);
  if (sentences) return sentences;
  if (
    error instanceof ApiError &&
    typeof error.body === "object" &&
    error.body !== null &&
    "detail" in error.body &&
    typeof error.body.detail === "string" &&
    error.body.detail.length > 0
  ) {
    return error.body.detail;
  }
  return fallback;
}

// A validation problem keeps a generic English `detail` and lists the sentences
// for the person in `errors`.
function validationSentences(error: unknown): string | null {
  if (
    !(error instanceof ApiError) ||
    typeof error.body !== "object" ||
    error.body === null ||
    !("errors" in error.body) ||
    !Array.isArray(error.body.errors)
  ) {
    return null;
  }
  const messages = (error.body.errors as unknown[]).flatMap((entry) =>
    typeof entry === "object" &&
    entry !== null &&
    "message" in entry &&
    typeof entry.message === "string" &&
    entry.message.length > 0
      ? [entry.message]
      : [],
  );
  return messages.length > 0 ? [...new Set(messages)].join(" ") : null;
}
