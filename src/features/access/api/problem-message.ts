import { ApiError } from "@/shared/lib/api/errors";

// The API answers a refused change with a problem whose `detail` is a sentence
// for the administrator (400 and 409). Anything else gets the fallback.
export function problemMessage(error: unknown, fallback: string): string {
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
