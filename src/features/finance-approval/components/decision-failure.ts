import { ApiError } from "@/shared/lib/api/errors";

// 404 or 409: someone else decided, or the order changed; the queue reloads.
export function isGone(error: unknown) {
  return (
    error instanceof ApiError && (error.status === 404 || error.status === 409)
  );
}

export const GONE_MESSAGE =
  "Este pedido já saiu da fila. A lista foi atualizada.";
