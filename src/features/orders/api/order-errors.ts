import { ApiError } from "@/shared/lib/api/errors";

// The card's messages for the API codes, and the task owner's where the card
// has none (2026-12-03).
const MESSAGES: Record<string, string> = {
  order_not_found: "Pedido não encontrado",
  customer_not_found: "Cliente não encontrado",
  customer_not_active: "Cliente não está ativo",
  product_unavailable: "Produto indisponível",
  item_not_found: "Este item não está mais no pedido",
  quantity_limit: "A quantidade deste item passaria de 9999",
  items_limit: "O pedido pode ter no máximo 50 itens",
  not_draft: "Só o rascunho pode ser editado",
  version_conflict: "O pedido mudou em outra aba",
};

// The order on screen is no longer the API's: read it again.
const RELOADS = new Set(["version_conflict", "item_not_found", "not_draft"]);

export const FALLBACK_MESSAGE =
  "Não foi possível salvar agora. Tente de novo em instantes.";

export function orderErrorCode(error: unknown): string | undefined {
  if (!(error instanceof ApiError)) return undefined;
  const { body } = error;
  return body !== null &&
    typeof body === "object" &&
    "code" in body &&
    typeof body.code === "string"
    ? body.code
    : undefined;
}

export function orderErrorMessage(error: unknown): string {
  const code = orderErrorCode(error);
  return (code === undefined ? undefined : MESSAGES[code]) ?? FALLBACK_MESSAGE;
}

export function reloadsOrder(error: unknown): boolean {
  const code = orderErrorCode(error);
  return code !== undefined && RELOADS.has(code);
}
