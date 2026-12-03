import { describe, expect, it } from "vitest";

import { ApiError } from "@/shared/lib/api/errors";

import {
  FALLBACK_MESSAGE,
  orderErrorMessage,
  reloadsOrder,
} from "../api/order-errors";
import { QUANTITY_MESSAGE, parseQuantity } from "../types/order";

import { problem } from "./order-fixtures";

function apiError(status: number, code?: string) {
  return new ApiError("failed", {
    status,
    url: "",
    body: code === undefined ? undefined : problem(status, code),
  });
}

describe("orderErrorMessage", () => {
  it.each([
    [404, "order_not_found", "Pedido não encontrado"],
    [404, "customer_not_found", "Cliente não encontrado"],
    [422, "customer_not_active", "Cliente não está ativo"],
    [422, "product_unavailable", "Produto indisponível"],
    [404, "item_not_found", "Este item não está mais no pedido"],
    [422, "quantity_limit", "A quantidade deste item passaria de 9999"],
    [422, "items_limit", "O pedido pode ter no máximo 50 itens"],
    [409, "not_draft", "Só o rascunho pode ser editado"],
    [409, "version_conflict", "O pedido mudou em outra aba"],
  ])("maps %i %s to %j", (status, code, message) => {
    expect(orderErrorMessage(apiError(status, code))).toBe(message);
  });

  it.each([
    ["an unknown code", apiError(422, "something_new")],
    ["a problem without a code", apiError(500)],
    ["a network failure", new TypeError("Failed to fetch")],
  ])("falls back for %s", (_name, error) => {
    expect(orderErrorMessage(error)).toBe(FALLBACK_MESSAGE);
    expect(FALLBACK_MESSAGE).toBe(
      "Não foi possível salvar agora. Tente de novo em instantes.",
    );
  });
});

describe("reloadsOrder", () => {
  it.each([
    ["version_conflict", 409, true],
    ["item_not_found", 404, true],
    ["not_draft", 409, true],
    ["items_limit", 422, false],
    ["product_unavailable", 422, false],
  ])("%s reloads the order: %s", (code, status, reloads) => {
    expect(reloadsOrder(apiError(status, code))).toBe(reloads);
  });

  it("does not reload after a failure without a code", () => {
    expect(reloadsOrder(new TypeError("Failed to fetch"))).toBe(false);
  });
});

describe("parseQuantity (RN-06)", () => {
  it.each([
    ["1", 1],
    ["20", 20],
    [" 25 ", 25],
    ["9999", 9999],
  ])("accepts %j", (text, quantity) => {
    expect(parseQuantity(text)).toBe(quantity);
  });

  it.each(["", "0", "10000", "0,5", "2.5", "-1", "1e3", "abc", "12a"])(
    "refuses %j",
    (text) => {
      expect(parseQuantity(text)).toBeNull();
    },
  );

  it("has the card's message", () => {
    expect(QUANTITY_MESSAGE).toBe("Informe um número inteiro de 1 a 9999");
  });
});
