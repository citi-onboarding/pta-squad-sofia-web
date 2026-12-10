import { describe, expect, it } from "vitest";

import { reasonLabel, ruleLabel } from "../components/reason-label";

describe("reasonLabel", () => {
  it.each([
    ["Invalid CNPJ", "CNPJ inválido"],
    ["Product not linked", "Produto sem correspondência no catálogo"],
    ["The ERP is the source", "Já está no ERP: vale o ERP"],
    ["Something new", "Something new"],
    [
      "Client code normalized; Something new",
      "Código do cliente padronizado; Something new",
    ],
    ["constructor", "constructor"],
    [null, "Sem motivo registrado"],
  ])("shows %s as %s", (reason, label) => {
    expect(reasonLabel(reason)).toBe(label);
  });

  // The reasons of the pending rows that the first dictionary left out.
  it.each([
    [
      "Repeated code without a unique latest record",
      "Código repetido sem um cadastro mais recente",
    ],
    ["Invalid title number", "Número de título inválido"],
    ["Invalid installment", "Parcela inválida"],
    ["Due date before issue date", "Vencimento anterior à emissão"],
    ["Negative amount outside a reversal", "Valor negativo fora de um estorno"],
    [
      "Conflicting amounts without one closing value",
      "Valores em conflito sem um que feche o pedido",
    ],
  ])("translates %s", (reason, label) => {
    expect(reasonLabel(reason)).toBe(label);
  });

  it("keeps the code of an unknown rule", () => {
    expect(ruleLabel("PAYMENT_STATUS_RULE")).toBe(
      "Situação definida pela data de pagamento",
    );
    expect(ruleLabel("A_RULE_OF_TOMORROW")).toBe("A_RULE_OF_TOMORROW");
  });
});
