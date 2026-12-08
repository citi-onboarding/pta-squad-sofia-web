// Answers shaped like the API contract of S3-03 (add-contract-deadlines): the
// six sample contracts as GET /api/v1/contracts lists them on 06/12/2026.
export const API_URL = "http://localhost:3001";
export const CONTRACTS_URL = `${API_URL}/api/v1/contracts`;

export const ipojuca = {
  id: "5f0c1a52-7f0e-4d8a-9c1e-5a2b3c4d5e01",
  number: "CF-2025-019",
  customerCode: "C0093",
  customerName: "Construções Ipojuca S.A.",
  startDate: "2025-12-10",
  endDate: "2026-12-09",
  noticeDays: 15,
  noticeDeadline: "2026-11-24",
  autoRenewal: false,
  renewedTimes: 0,
  situation: { code: "NOTICE_OVERDUE", label: "Prazo de aviso vencido" },
  amendments: [],
  paymentTerms: "Boleto 28 dias",
  minMonthlyVolumeCents: 3_500_000,
};

export const sobral = {
  id: "5f0c1a52-7f0e-4d8a-9c1e-5a2b3c4d5e02",
  number: "CF-2026-002",
  customerCode: "C0010",
  customerName: "Construções Sobral S.A.",
  startDate: "2026-01-15",
  endDate: "2027-01-14",
  noticeDays: 30,
  noticeDeadline: "2026-12-15",
  autoRenewal: false,
  renewedTimes: 0,
  situation: { code: "NOTICE_DUE", label: "Avisar até 15/12/2026" },
  amendments: [],
  paymentTerms: "Boleto 30 e 60 dias",
  minMonthlyVolumeCents: 6_000_000,
};

export const palmares = {
  id: "5f0c1a52-7f0e-4d8a-9c1e-5a2b3c4d5e03",
  number: "CF-2026-005",
  customerCode: "C0107",
  customerName: "Serviços Elétricos Palmares Ltda",
  startDate: "2026-03-01",
  endDate: "2027-02-28",
  noticeDays: 60,
  noticeDeadline: "2026-12-30",
  autoRenewal: true,
  renewedTimes: 0,
  situation: { code: "NOTICE_DUE", label: "Avisar até 30/12/2026" },
  amendments: [],
  paymentTerms: "Boleto 30, 60 e 90 dias",
  minMonthlyVolumeCents: 5_000_000,
};

export const surubim = {
  id: "5f0c1a52-7f0e-4d8a-9c1e-5a2b3c4d5e04",
  number: "CF-2025-016",
  customerCode: "C0014",
  customerName: "Comercial Surubim Ltda",
  startDate: "2025-11-16",
  endDate: "2027-05-15",
  noticeDays: 30,
  noticeDeadline: "2027-04-15",
  autoRenewal: false,
  renewedTimes: 0,
  situation: { code: "ON_TRACK", label: "Em dia" },
  amendments: [{ number: 1, signedAt: "2026-11-03" }],
  paymentTerms: "Boleto 30 e 60 dias",
  minMonthlyVolumeCents: 5_500_000,
};

export const beloJardim = {
  id: "5f0c1a52-7f0e-4d8a-9c1e-5a2b3c4d5e05",
  number: "CF-2025-011",
  customerCode: "C0091",
  customerName: "Materiais Belo Jardim S.A.",
  startDate: "2025-11-01",
  endDate: "2026-10-31",
  noticeDays: 30,
  noticeDeadline: "2026-10-01",
  autoRenewal: false,
  renewedTimes: 0,
  situation: { code: "EXPIRED", label: "Vencido" },
  amendments: [],
  paymentTerms: "Boleto 30 e 60 dias",
  minMonthlyVolumeCents: 7_000_000,
};

export const maracatu = {
  id: "5f0c1a52-7f0e-4d8a-9c1e-5a2b3c4d5e06",
  number: "CF-2025-014",
  customerCode: "C0032",
  customerName: "Construtora Maracatu Ltda",
  startDate: "2025-12-01",
  endDate: "2026-11-30",
  noticeDays: 30,
  noticeDeadline: "2026-10-31",
  autoRenewal: false,
  renewedTimes: 0,
  situation: { code: "EXPIRED", label: "Vencido" },
  amendments: [],
  paymentTerms: "Boleto 30, 60 e 90 dias",
  minMonthlyVolumeCents: 4_000_000,
};

// The API's order on 06/12/2026: nearest deadline first, expired last.
export const sixContracts = [
  ipojuca,
  sobral,
  palmares,
  surubim,
  beloJardim,
  maracatu,
];

// Palmares on 01/03/2027 with no non-renewal: the period moved by 12 months.
export const palmaresRenewed = {
  ...palmares,
  startDate: "2027-03-01",
  endDate: "2028-02-29",
  noticeDeadline: "2027-12-31",
  renewedTimes: 1,
  situation: { code: "AUTO_RENEWED", label: "Renovado automaticamente" },
};

export function contractList(items: unknown[]) {
  return { items };
}
