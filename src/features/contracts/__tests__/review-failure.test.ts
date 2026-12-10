import { describe, expect, it } from "vitest";

import { ApiError } from "@/shared/lib/api/errors";

import { readReviewFailure } from "../api/review-failure";

import { problem } from "./proposal-fixtures";

// Spec: contracts — "Review errors by code".
function failure(status: number, code?: string, extra = {}) {
  return new ApiError("failed", {
    status,
    url: "http://localhost:3001/api/v1/contract-proposals/x/save",
    body: problem(status, code, extra),
  });
}

describe("readReviewFailure", () => {
  it.each([
    [
      404,
      "proposal_not_found",
      "Este documento não tem contrato para conferir.",
    ],
    [
      409,
      "proposal_not_pending",
      "Este contrato já foi salvo ou descartado, ou ainda está sendo lido. Recarregue a página.",
    ],
    [
      409,
      "proposal_customer_missing",
      "Escolha o cliente do documento antes de salvar.",
    ],
    [422, "proposal_incomplete", "Preencha os campos obrigatórios."],
    [
      422,
      "proposal_items_mismatch",
      "O contrato mudou desde que a página abriu. Recarregue a página.",
    ],
    [409, "contract_duplicate", "Este contrato ou aditivo já está salvo."],
    [409, "contract_customer_mismatch", "O contrato salvo é de outro cliente."],
    [
      422,
      "contract_invalid_dates",
      "As datas ou o aviso prévio não são válidos.",
    ],
    [
      503,
      "contracts_unavailable",
      "Não é possível salvar contratos agora. Tente mais tarde.",
    ],
    [
      429,
      "extraction_retry_limit",
      "Este contrato atingiu o limite de leituras de hoje. Tente amanhã.",
    ],
    [
      503,
      "triage_unavailable",
      "A leitura de documentos está indisponível agora. Tente mais tarde.",
    ],
    [400, undefined, "Algum valor não pode ser salvo. Confira os campos."],
    [
      400,
      "something_new",
      "Algum valor não pode ser salvo. Confira os campos.",
    ],
    [500, undefined, "Não foi possível concluir agora. Tente de novo."],
    [409, "something_new", "Não foi possível concluir agora. Tente de novo."],
  ])("%i %s reads %j", (status, code, message) => {
    expect(readReviewFailure(failure(status, code)).message).toBe(message);
  });

  it("names the contract of an amendment whose contract is not saved", () => {
    expect(
      readReviewFailure(
        failure(409, "base_contract_not_saved", { number: "CF-2025-016" }),
      ).message,
    ).toBe("O contrato CF-2025-016 deste aditivo ainda não foi salvo.");
  });

  it("keeps the fields the API says are missing", () => {
    expect(
      readReviewFailure(
        failure(422, "proposal_incomplete", {
          fields: [
            { item: 0, field: "startDate" },
            { item: 1, field: "amendmentNumber" },
          ],
        }),
      ).fields,
    ).toEqual([
      { item: 0, field: "startDate" },
      { item: 1, field: "amendmentNumber" },
    ]);
  });

  it("offers the customer change only when the customer is missing", () => {
    expect(
      readReviewFailure(failure(409, "proposal_customer_missing"))
        .offerCustomerChange,
    ).toBe(true);
    expect(
      readReviewFailure(failure(409, "contract_duplicate")).offerCustomerChange,
    ).toBe(false);
  });

  it("marks a 403 as no access", () => {
    expect(readReviewFailure(failure(403)).noAccess).toBe(true);
  });

  it("reads an error that is not from the API as the generic text", () => {
    expect(readReviewFailure(new TypeError("offline")).message).toBe(
      "Não foi possível concluir agora. Tente de novo.",
    );
  });
});
