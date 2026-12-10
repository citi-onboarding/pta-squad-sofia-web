import { describe, expect, it } from "vitest";

import { errorLabel } from "../components/error-label";

// Every format the API can record in a run (describeSyncError, the jobs).
describe("errorLabel", () => {
  it.each([
    ["listCustomers could not reach the ERP.", "ERP fora do ar (sem conexão)"],
    ["listReceivables failed with 503.", "ERP fora do ar (503)"],
    ["listProducts failed with 429.", "Limite de uso do ERP (429)"],
    ["listProducts failed with 500.", "ERP respondeu com erro (500)"],
    ["listCustomers failed with 401.", "ERP respondeu com erro (401)"],
    ["ERP request limit reached; try again shortly.", "Limite de uso do ERP"],
    [
      "listCustomers took longer than 10000 ms.",
      "ERP demorou demais a responder",
    ],
    [
      "listProducts returned data that doesn't match the ERP contract.",
      "ERP enviou dados fora do formato esperado",
    ],
    [
      "listCustomers reports 900 pages, more than the limit of 500.",
      "ERP informou páginas demais",
    ],
    [
      "listCustomers changed from 3 to 4 pages during the read.",
      "Os dados do ERP mudaram durante a leitura",
    ],
    [
      "listReceivables returned 2 of 3 items.",
      "ERP enviou dados incompletos (2 de 3)",
    ],
    ["ERP_API_KEY is not set.", "Chave de acesso ao ERP não configurada"],
    [
      "The ERP returned no products; nothing was marked.",
      "ERP não enviou nenhum registro; nada foi marcado",
    ],
    [
      "emissao is not a valid date (expected YYYY-MM-DD).",
      "ERP enviou uma data inválida (emissao)",
    ],
    [
      "atualizadoEm is not a valid date-time with a time zone.",
      "ERP enviou data e hora inválidas (atualizadoEm)",
    ],
    [
      "valorCentavos must be integer cents.",
      "ERP enviou um valor inválido (valorCentavos)",
    ],
    [
      "Database error P2002 (PrismaClientKnownRequestError).",
      "Erro no banco de dados (P2002)",
    ],
    [
      "Database rejected the data (PrismaClientValidationError).",
      "O banco de dados recusou os dados",
    ],
    ["Unexpected sync error (TypeError).", "Erro inesperado (TypeError)"],
    ["Unexpected sync error.", "Erro inesperado"],
    ["1 contract failed", "1 contrato falhou"],
    ["3 contracts failed", "3 contratos falharam"],
    ["Something new happened.", "Something new happened."],
  ])("shows %s as %s", (message, label) => {
    expect(errorLabel(message)).toBe(label);
  });

  it.each([
    [
      "customers: listCustomers failed with 503.; products: listProducts failed with 503.; receivables: listReceivables failed with 503.",
      "ERP fora do ar (503) em clientes, produtos e títulos",
    ],
    [
      "customers: listCustomers could not reach the ERP.; receivables: listReceivables could not reach the ERP.",
      "ERP fora do ar (sem conexão) em clientes e títulos",
    ],
    [
      "products: listProducts failed with 429.",
      "Limite de uso do ERP (429) em produtos",
    ],
    [
      "customers: listCustomers failed with 503.; products: The ERP returned no products; nothing was marked.; receivables: ERP request limit reached; try again shortly.",
      "Clientes: ERP fora do ar (503); Produtos: ERP não enviou nenhum registro; nada foi marcado; Títulos: Limite de uso do ERP",
    ],
    [
      "customers: Something new.; products: listProducts failed with 503.",
      "Clientes: Something new.; Produtos: ERP fora do ar (503)",
    ],
  ])("joins the job message %s", (message, label) => {
    expect(errorLabel(message)).toBe(label);
  });
});
