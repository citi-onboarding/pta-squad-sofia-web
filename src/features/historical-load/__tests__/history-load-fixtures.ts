// Fictitious data only: no value here comes from a real spreadsheet.
export const API_URL = "http://localhost:3001";
export const HISTORY_LOAD_URL = `${API_URL}/api/v1/admin/history-load`;

export const CUSTOMERS = "Clientes - Comercial.xlsx";
export const ORDERS = "Pedidos 2025-2026 - Comercial.xlsx";
export const TITLES = "titulos.csv";

const file = (
  name: string,
  rows: number,
  loaded: number,
  corrected: number,
  discarded: number,
  pending: number,
) => ({ file: name, rows, loaded, corrected, discarded, pending });

export function historyLoad() {
  return {
    run: {
      id: "00000000-0000-4000-8000-0000000000aa",
      status: "SUCCEEDED",
      startedAt: "2026-12-09T10:40:00.000Z",
      finishedAt: "2026-12-09T10:41:00.000Z",
      exportedOn: "2026-11-30",
    },
    files: [
      file(CUSTOMERS, 1200, 1198, 3, 1, 1),
      file(ORDERS, 3, 1, 1, 0, 2),
      file(TITLES, 3, 1, 0, 2, 0),
    ],
    ruleImpacts: {
      PAYMENT_STATUS_RULE: { rows: 2, cents: 150_000 },
      A_RULE_OF_TOMORROW: { rows: 1, cents: 100 },
    },
    reasons: [
      {
        file: CUSTOMERS,
        destination: "PENDING",
        reason: "Invalid CNPJ",
        count: 1,
      },
      {
        file: ORDERS,
        destination: "PENDING",
        reason: "Product not linked",
        count: 2,
      },
      {
        file: CUSTOMERS,
        destination: "DISCARDED",
        reason: "Blank row",
        count: 1,
      },
      {
        file: TITLES,
        destination: "DISCARDED",
        reason: "The ERP is the source",
        count: 2,
      },
    ],
    rows: [
      {
        file: CUSTOMERS,
        rowPosition: 4,
        destination: "PENDING",
        reason: "Invalid CNPJ",
        originalRow: { Nome: "Loja Inventada", CNPJ: "000", Obs: null },
      },
      {
        file: ORDERS,
        rowPosition: 2,
        destination: "PENDING",
        reason: "Product not linked",
        originalRow: { Produto: "cabo inventado" },
      },
      {
        file: ORDERS,
        rowPosition: 3,
        destination: "PENDING",
        reason: "Client code normalized; Something new",
        originalRow: { Produto: "outro cabo" },
      },
      {
        file: CUSTOMERS,
        rowPosition: 9,
        destination: "DISCARDED",
        reason: "Blank row",
        originalRow: { Nome: null },
      },
    ],
  };
}
