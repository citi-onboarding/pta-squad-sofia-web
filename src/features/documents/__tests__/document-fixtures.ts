export const API_URL = "http://localhost:3001";
export const DOCUMENTS_URL = `${API_URL}/api/v1/documents`;
export const DOCUMENT_ID = "5fa7aebd-914b-4e78-b848-fc71df93eb2d";

// A PDF signature followed by one byte: enough for the client, never parsed.
export const pdfBytes = new Uint8Array([37, 80, 68, 70, 45, 255]);

export type MetadataFixture = {
  id: string;
  status: "READ" | "UNREADABLE" | "TRIAGED";
  originalName: string;
  sizeBytes: number;
  pageCount: number;
  readable: boolean;
  uploadedAt: string;
  readAt: string | null;
};

export function metadata(
  overrides: Partial<MetadataFixture> = {},
): MetadataFixture {
  const unreadable = overrides.status === "UNREADABLE";
  return {
    id: DOCUMENT_ID,
    status: "READ",
    originalName: "contrato-palmares.pdf",
    sizeBytes: 6,
    pageCount: 2,
    readable: !unreadable,
    uploadedAt: "2026-12-07T13:00:00.000Z",
    readAt: "2026-12-07T13:00:11.000Z",
    ...overrides,
  };
}

export function problem(status: number, code?: string) {
  return {
    type: "about:blank",
    status,
    title: "Problem",
    detail: "An English detail the screen must never show.",
    ...(code === undefined ? {} : { code }),
  };
}
