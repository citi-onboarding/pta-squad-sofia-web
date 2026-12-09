// Answers shaped like the API contract of S3-06 (add-contract-proposal,
// contract-proposal.http-schemas.ts): the queue and one proposal.
import { API_URL } from "./contracts-fixtures";

export const PROPOSALS_URL = `${API_URL}/api/v1/contract-proposals`;
export const PALMARES_DOCUMENT = "8b1f6a52-1c3e-4f0a-9d2b-000000000005";
export const SURUBIM_DOCUMENT = "8b1f6a52-1c3e-4f0a-9d2b-000000000016";

export const proposalUrl = (documentId: string, action = "") =>
  `${PROPOSALS_URL}/${documentId}${action === "" ? "" : `/${action}`}`;

export const documentFileUrl = (documentId: string) =>
  `${API_URL}/api/v1/documents/${documentId}/file`;

const field = <T>(
  value: T | null,
  text: string | null = null,
  excerpt: string | null = null,
) => ({ value, text, excerpt });

const empty = () => field(null);

export const ANA = { name: "Ana Souza", role: "SELLER" };
export const MARINA = { name: "Marina Lima", role: "SALES_MANAGER" };

export const palmaresQueueItem = {
  documentId: PALMARES_DOCUMENT,
  fileName: "contrato-palmares.pdf",
  uploadedBy: MARINA,
  uploadedAt: "2026-12-08T13:00:00.000Z",
  status: "READY",
  customer: { code: "C0107", name: "Serviços Elétricos Palmares Ltda" },
  contractNumber: "CF-2026-005",
  flags: [],
};

export const surubimQueueItem = {
  documentId: SURUBIM_DOCUMENT,
  fileName: "contrato-surubim.pdf",
  uploadedBy: ANA,
  uploadedAt: "2026-12-05T12:00:00.000Z",
  status: "READY",
  customer: null,
  contractNumber: "CF-2025-016",
  flags: ["NO_CUSTOMER", "WAITING_FOR_CONTRACT"],
};

export const queue = (items: unknown[]) => ({ items });

const palmaresConditions = {
  startDate: "2026-03-01",
  endDate: "2027-02-28",
  noticeDays: 60,
  noticeDeadline: "2026-12-30",
  autoRenewal: true,
  paymentTerms: null,
  minMonthlyVolumeCents: 1_500_000,
};

export const palmaresContract = {
  kind: "CONTRACT",
  number: field(
    "CF-2026-005",
    "CF-2026-005",
    "Contrato de Fornecimento nº CF-2026-005",
  ),
  amendmentNumber: empty(),
  startDate: field(
    "2026-03-01",
    "1º de março de 2026",
    "vigência a partir de 1º de março de 2026",
  ),
  startsAtSignature: empty(),
  endDate: field(
    "2027-02-28",
    "28 de fevereiro de 2027",
    "até 28 de fevereiro de 2027",
  ),
  termMonths: empty(),
  signedAt: empty(),
  noticeDays: field(
    60,
    "60 (sessenta) dias",
    "aviso prévio de 60 (sessenta) dias",
  ),
  autoRenewal: field(
    true,
    "renovação automática",
    "com renovação automática por igual período",
  ),
  paymentTerms: empty(),
  minMonthlyVolumeCents: field(
    1_500_000,
    "R$ 15.000,00",
    "volume mínimo mensal de R$ 15.000,00",
  ),
  conditions: palmaresConditions,
  inherited: [],
};

export const palmaresProposal = {
  documentId: PALMARES_DOCUMENT,
  status: "READY",
  document: {
    fileName: "contrato-palmares.pdf",
    uploadedBy: MARINA,
    uploadedAt: "2026-12-08T13:00:00.000Z",
  },
  customer: { code: "C0107", name: "Serviços Elétricos Palmares Ltda" },
  items: [palmaresContract],
  inForce: { number: "CF-2026-005", ...palmaresConditions },
  observations: [],
  flags: [],
};

const surubimConditions = {
  startDate: "2025-11-16",
  endDate: "2027-05-15",
  noticeDays: 30,
  noticeDeadline: "2027-04-15",
  autoRenewal: false,
  paymentTerms: "Boleto 28 dias",
  minMonthlyVolumeCents: null,
};

export const surubimProposal = {
  documentId: SURUBIM_DOCUMENT,
  status: "READY",
  document: {
    fileName: "contrato-surubim.pdf",
    uploadedBy: ANA,
    uploadedAt: "2026-12-05T12:00:00.000Z",
  },
  customer: null,
  items: [
    {
      ...palmaresContract,
      number: field("CF-2025-016", "CF-2025-016", "Contrato nº CF-2025-016"),
      startDate: field("2025-11-16", "16/11/2025", "início em 16/11/2025"),
      endDate: field("2026-11-15", "15/11/2026", "término em 15/11/2026"),
      noticeDays: field(30, "30 dias", "aviso de 30 dias"),
      autoRenewal: field(
        false,
        "dependerá de termo aditivo",
        "renovação dependerá de termo aditivo",
      ),
      minMonthlyVolumeCents: empty(),
      paymentTerms: field(
        "Boleto 28 dias",
        "boleto 28 dias",
        "pagamento por boleto 28 dias",
      ),
      conditions: {
        ...surubimConditions,
        endDate: "2026-11-15",
        noticeDeadline: "2026-10-16",
      },
    },
    {
      ...palmaresContract,
      kind: "AMENDMENT",
      number: field(
        "CF-2025-016",
        "CF-2025-016",
        "Primeiro Termo Aditivo ao Contrato nº CF-2025-016",
      ),
      amendmentNumber: field(1, "Primeiro", "Primeiro Termo Aditivo"),
      startDate: empty(),
      endDate: field(
        "2027-05-15",
        "15/05/2027",
        "prorroga a vigência até 15/05/2027",
      ),
      noticeDays: empty(),
      autoRenewal: empty(),
      minMonthlyVolumeCents: empty(),
      conditions: surubimConditions,
      inherited: ["noticeDays", "autoRenewal", "paymentTerms"],
    },
  ],
  inForce: { number: "CF-2025-016", ...surubimConditions },
  observations: [
    { text: "O aditivo cita o contrato em duas linhas.", fromDocument: false },
  ],
  flags: [
    { code: "NO_CUSTOMER" },
    { code: "WAITING_FOR_CONTRACT", number: "CF-2025-016" },
  ],
};

export function problem(status: number, code?: string, extra = {}) {
  return {
    type: "about:blank",
    title: "Problem",
    status,
    detail: "An English detail the screen must never show.",
    ...(code === undefined ? {} : { code }),
    ...extra,
  };
}
