// Responses shaped like the API contract of S2-05 (customers module).
export const API_URL = "http://localhost:3001";
export const SEARCH_URL = `${API_URL}/api/v1/customers`;
export const SYNC_STATUS_URL = `${API_URL}/api/v1/erp-sync/status`;

export function profileUrl(code: string) {
  return `${SEARCH_URL}/${code}`;
}

export const maracatuSummary = {
  code: "C0001",
  legalName: "Construtora Maracatu Ltda",
  cnpj: "12.345.678/0001-90",
  city: "Recife",
  state: "PE",
  status: "ATIVO",
};

export const sobralSummary = {
  code: "C0002",
  legalName: "Construções Sobral Ltda",
  cnpj: "22.333.444/0001-55",
  city: "Caruaru",
  state: "PE",
  status: "BLOQUEADO",
};

export const maracatuProfile = {
  customer: {
    code: "C0001",
    legalName: "Construtora Maracatu Ltda",
    cnpj: "12.345.678/0001-90",
    city: "Recife",
    state: "PE",
    segment: "Construção",
    status: "ATIVO",
  },
  seller: { code: "V07", name: "Patrícia Lima" },
  credit: {
    creditLimitCents: 5_000_000,
    unpaidReceivablesCents: 1_500_000,
    sentOrdersWithoutReceivablesCents: 500_000,
    approvedOrSendingOrdersCents: 800_000,
    availableCreditCents: 2_200_000,
  },
  overdueReceivablesCents: 300_000,
  overdueReceivables: [
    {
      number: 4471,
      installment: "2/3",
      amountCents: 300_000,
      dueOn: "2026-11-20",
      source: "ERP",
      daysOverdue: 11,
    },
  ] as {
    number: number;
    installment: string;
    amountCents: number;
    dueOn: string;
    source: "ERP" | "SPREADSHEET";
    daysOverdue: number;
  }[],
  spreadsheetReceivables: [] as {
    number: number;
    installment: string;
    amountCents: number;
    dueOn: string;
    status: string;
  }[],
  spreadsheetExportedOn: "2026-11-06" as string | null,
};

type Profile = typeof maracatuProfile;

export function profileWith({
  customer = {},
  seller,
  credit = {},
  overdueReceivablesCents,
  overdueReceivables,
  spreadsheetReceivables,
  spreadsheetExportedOn,
}: {
  customer?: Partial<Profile["customer"]>;
  seller?: { code: string; name: string | null };
  credit?: Partial<Profile["credit"]>;
  overdueReceivablesCents?: number;
  overdueReceivables?: Profile["overdueReceivables"];
  spreadsheetReceivables?: Profile["spreadsheetReceivables"];
  spreadsheetExportedOn?: string | null;
} = {}) {
  return {
    ...maracatuProfile,
    customer: { ...maracatuProfile.customer, ...customer },
    seller: seller ?? maracatuProfile.seller,
    credit: { ...maracatuProfile.credit, ...credit },
    overdueReceivablesCents:
      overdueReceivablesCents ?? maracatuProfile.overdueReceivablesCents,
    overdueReceivables:
      overdueReceivables ?? maracatuProfile.overdueReceivables,
    spreadsheetReceivables:
      spreadsheetReceivables ?? maracatuProfile.spreadsheetReceivables,
    spreadsheetExportedOn:
      spreadsheetExportedOn === undefined
        ? maracatuProfile.spreadsheetExportedOn
        : spreadsheetExportedOn,
  };
}
