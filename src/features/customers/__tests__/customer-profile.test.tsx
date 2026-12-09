import { QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import type { JsonBodyType } from "msw";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";

import { createApiClient } from "@/shared/lib/api/create-client";
import { createQueryClient } from "@/shared/lib/query/create-query-client";
import { server } from "@/shared/testing/msw/server";

import { CustomerProfile } from "../components/customer-profile";
import type { CustomerProfileProps } from "../components/customer-profile";

import {
  API_URL,
  SYNC_STATUS_URL,
  maracatuProfile,
  profileUrl,
  profileWith,
} from "./customer-fixtures";

// Spec: customers — "Customer profile header", "Available credit", "Overdue
// receivables", "New order", and "Profile not found". The credit breakdown
// lines and the spreadsheet section await PM confirmation.

const NOTICE_TITLE = "Este cliente não pode comprar agora";

function respondWith(body: JsonBodyType, code = "C0001") {
  server.use(
    http.get(SYNC_STATUS_URL, () =>
      HttpResponse.json({ lastSuccessfulSyncAt: "2026-12-01T14:00:00Z" }),
    ),
    http.get(profileUrl(code), () => HttpResponse.json(body)),
  );
}

function renderProfile({
  role = "SELLER",
  code = "C0001",
}: { role?: CustomerProfileProps["role"]; code?: string } = {}) {
  const onStartOrder = vi.fn();

  render(
    <MemoryRouter>
      <QueryClientProvider client={createQueryClient()}>
        <CustomerProfile
          client={createApiClient({ baseUrl: API_URL })}
          code={code}
          role={role}
          onStartOrder={onStartOrder}
        />
      </QueryClientProvider>
    </MemoryRouter>,
  );

  return { onStartOrder, user: userEvent.setup() };
}

// The value next to a line of the credit breakdown, with ordinary spaces.
function lineValue(label: string) {
  const term = screen.getByText(label, { selector: "dt" });
  return term.nextElementSibling?.textContent?.replace(/\s/g, " ");
}

const overdueFromSpreadsheet = {
  number: 9001,
  installment: "1/1",
  amountCents: 50_000,
  dueOn: "2026-11-30",
  source: "SPREADSHEET" as const,
  daysOverdue: 1,
};

// "Títulos vencidos": the number is the row header (S2-01 DataTable); the
// cells are Parcela, Valor, Vencimento, Origem, and Atraso.
const OVERDUE_DUE_ON = 2;
const OVERDUE_SOURCE = 3;
// "Títulos antigos": the cells are Valor, Vencimento, Status, and Fonte.
const OLD_DUE_ON = 1;

function cellOf(row: HTMLElement, column: number) {
  const cell = within(row).getAllByRole("cell")[column];
  if (!cell) throw new Error(`No cell ${String(column)} in the row.`);
  return cell;
}

function numberOf(row: HTMLElement) {
  return within(row).getByRole("rowheader");
}

async function title() {
  return screen.findByRole("heading", { level: 1 });
}

describe("CustomerProfile", () => {
  describe("header", () => {
    it("shows who the customer is: title, status, summary line, and the ERP data", async () => {
      respondWith(maracatuProfile);
      renderProfile();

      expect(await title()).toHaveTextContent("Construtora Maracatu Ltda");
      expect(screen.getByText("Ativo")).toBeInTheDocument();
      expect(
        screen.getByText("C0001 · Construção · Recife/PE"),
      ).toBeInTheDocument();
      const erp = screen.getByRole("region", { name: "Dados do ERP" });
      expect(within(erp).getByText("12.345.678/0001-90")).toBeInTheDocument();
      expect(within(erp).getByText("Recife/PE")).toBeInTheDocument();
      expect(within(erp).getByText("Construção")).toBeInTheDocument();
      expect(within(erp).getByText("Patrícia Lima")).toBeInTheDocument();
    });

    it("links back to the customer search", async () => {
      respondWith(maracatuProfile);
      renderProfile();
      await title();

      expect(screen.getByRole("link", { name: "Clientes" })).toHaveAttribute(
        "href",
        "/clientes",
      );
    });

    it.each([
      ["BLOQUEADO", "Bloqueado"],
      ["INATIVO", "Inativo"],
    ])("shows the %s status as the word %s", async (status, word) => {
      respondWith(profileWith({ customer: { status } }));
      renderProfile();
      await title();

      expect(screen.getByText(word)).toBeInTheDocument();
    });

    it("shows the seller code when the seller has no name", async () => {
      respondWith(profileWith({ seller: { code: "V11", name: null } }));
      renderProfile();
      await title();

      expect(screen.getByText("V11")).toBeInTheDocument();
    });

    it("shows the last sync badge with the available credit", async () => {
      respondWith(maracatuProfile);
      renderProfile();

      const credit = await screen.findByRole("region", { name: "Crédito" });
      expect(
        await within(credit).findByText("Atualizado em 01/12/2026, 11:00"),
      ).toBeInTheDocument();
    });
  });

  describe("available credit", () => {
    it("shows the available credit in reais", async () => {
      respondWith(maracatuProfile);
      renderProfile();
      await title();

      expect(screen.getByText("Limite disponível")).toBeInTheDocument();
      expect(screen.getByText("R$ 22.000,00")).toBeInTheDocument();
      expect(screen.queryByText("Acima do limite")).not.toBeInTheDocument();
    });

    it("shows a negative available credit with the minus sign and a warning tag", async () => {
      respondWith(profileWith({ credit: { availableCreditCents: -150_000 } }));
      renderProfile();
      await title();

      expect(screen.getByText("-R$ 1.500,00")).toBeInTheDocument();
      expect(screen.getByText("Acima do limite")).toBeInTheDocument();
    });

    it("says of how much the limit is the available credit", async () => {
      respondWith(maracatuProfile);
      renderProfile();
      await title();

      expect(
        screen.getByText(
          (_text, element) =>
            element?.textContent?.replace(/\s/g, " ") ===
            "disponível de R$ 50.000,00",
        ),
      ).toBeInTheDocument();
    });

    it("shows how much of the limit is already used", async () => {
      respondWith(maracatuProfile);
      renderProfile();
      await title();

      const meter = screen.getByRole("meter", { name: "Limite usado" });
      expect(meter).toHaveAttribute("aria-valuemin", "0");
      expect(meter).toHaveAttribute("aria-valuemax", "5000000");
      expect(meter).toHaveAttribute("aria-valuenow", "2800000");
      expect(meter.getAttribute("aria-valuetext")?.replace(/\s/g, " ")).toBe(
        "R$ 28.000,00 usados de R$ 50.000,00",
      );
      expect(meter).not.toHaveAttribute("data-over-limit");
    });

    it("fills the meter in the error tone above the limit", async () => {
      respondWith(profileWith({ credit: { availableCreditCents: -150_000 } }));
      renderProfile();
      await title();

      const meter = screen.getByRole("meter", { name: "Limite usado" });
      expect(meter).toHaveAttribute("aria-valuenow", "5000000");
      expect(meter).toHaveAttribute("data-over-limit", "true");
      expect(meter.getAttribute("aria-valuetext")?.replace(/\s/g, " ")).toBe(
        "R$ 51.500,00 usados de R$ 50.000,00, acima do limite",
      );
    });
  });

  // PM decision, 2026-12-02.
  describe("credit breakdown", () => {
    it("shows each line as the API returns it", async () => {
      respondWith(maracatuProfile);
      renderProfile();
      await title();

      expect(lineValue("Limite de crédito")).toBe("R$ 50.000,00");
      expect(lineValue("Não pagos")).toBe("R$ 15.000,00");
      expect(lineValue("dos quais vencido")).toBe("R$ 3.000,00");
      expect(lineValue("Pedidos enviados sem título")).toBe("R$ 5.000,00");
      expect(lineValue("Pedidos aprovados ou enviando")).toBe("R$ 8.000,00");
      expect(screen.getByText("R$ 22.000,00")).toBeInTheDocument();
    });

    it("shows R$ 0,00 overdue when nothing is overdue", async () => {
      respondWith(profileWith({ overdueReceivablesCents: 0 }));
      renderProfile();
      await title();

      expect(lineValue("dos quais vencido")).toBe("R$ 0,00");
    });

    it("never recomputes: amounts that do not add up are shown as they come", async () => {
      respondWith(
        profileWith({
          credit: { unpaidReceivablesCents: 999_900 },
          overdueReceivablesCents: 12_300,
        }),
      );
      renderProfile();
      await title();

      expect(lineValue("Não pagos")).toBe("R$ 9.999,00");
      expect(lineValue("dos quais vencido")).toBe("R$ 123,00");
      expect(screen.getByText("R$ 22.000,00")).toBeInTheDocument();
    });
  });

  describe("overdue receivables", () => {
    it("lists each overdue receivable with its days overdue", async () => {
      respondWith(maracatuProfile);
      renderProfile();
      await title();

      const table = screen.getByRole("table", { name: "Títulos vencidos" });
      const [, row] = within(table).getAllByRole("row");
      expect(within(row).getByText("4471")).toBeInTheDocument();
      expect(within(row).getByText("2/3")).toBeInTheDocument();
      expect(within(row).getByText("R$ 3.000,00")).toBeInTheDocument();
      expect(cellOf(row, OVERDUE_DUE_ON)).toHaveTextContent("20/11/2026");
      expect(cellOf(row, OVERDUE_SOURCE)).toHaveTextContent("ERP");
      expect(within(row).getByText("11 dias")).toBeInTheDocument();
    });

    it("says 1 dia in the singular and names the spreadsheet source", async () => {
      respondWith(
        profileWith({
          overdueReceivables: [
            {
              number: 9001,
              installment: "1/1",
              amountCents: 50_000,
              dueOn: "2026-11-30",
              source: "SPREADSHEET",
              daysOverdue: 1,
            },
          ],
        }),
      );
      renderProfile();
      await title();

      const table = screen.getByRole("table", { name: "Títulos vencidos" });
      expect(within(table).getByText("1 dia")).toBeInTheDocument();
      const [, row] = within(table).getAllByRole("row");
      expect(cellOf(row, OVERDUE_SOURCE)).toHaveTextContent("planilha");
    });

    it("shows the source of each overdue receivable as ERP or planilha", async () => {
      respondWith(
        profileWith({
          overdueReceivables: [
            { ...overdueFromSpreadsheet, number: 9002 },
            { ...overdueFromSpreadsheet, number: 9003, source: "ERP" },
          ],
        }),
      );
      renderProfile();
      await title();

      const table = screen.getByRole("table", { name: "Títulos vencidos" });
      const [, spreadsheetRow, erpRow] = within(table).getAllByRole("row");
      expect(cellOf(spreadsheetRow, OVERDUE_SOURCE)).toHaveTextContent(
        "planilha",
      );
      expect(cellOf(erpRow, OVERDUE_SOURCE)).toHaveTextContent("ERP");
    });

    // Task owner, 2026-12-04: below 1024 px the "Vencimento" and "Origem"
    // columns go away, so the due date and the source show under the number
    // (the CSS hides them from 1024 px).
    it("also shows the due date and the source under each receivable number, for small screens", async () => {
      respondWith(
        profileWith({
          overdueReceivables: [
            { ...overdueFromSpreadsheet, number: 9002 },
            { ...overdueFromSpreadsheet, number: 9003, source: "ERP" },
          ],
        }),
      );
      renderProfile();
      await title();

      const table = screen.getByRole("table", { name: "Títulos vencidos" });
      const [, spreadsheetRow, erpRow] = within(table).getAllByRole("row");
      const spreadsheetNumber = numberOf(spreadsheetRow);
      expect(spreadsheetNumber).toHaveTextContent("9002");
      expect(
        within(spreadsheetNumber).getByText("planilha"),
      ).toBeInTheDocument();
      expect(
        within(spreadsheetNumber).getByText("30/11/2026"),
      ).toBeInTheDocument();
      expect(within(numberOf(erpRow)).getByText("ERP")).toBeInTheDocument();
      expect(
        within(numberOf(erpRow)).getByText("30/11/2026"),
      ).toBeInTheDocument();
    });

    it("says when nothing is overdue", async () => {
      respondWith(profileWith({ overdueReceivables: [] }));
      renderProfile();
      await title();

      expect(
        screen.getByText("Nenhum título vencido. O cliente está em dia."),
      ).toBeInTheDocument();
    });
  });

  // PM decision, 2026-12-02.
  describe("spreadsheet receivables", () => {
    const oldReceivables = [
      {
        number: 3001,
        installment: "1/1",
        amountCents: 120_000,
        dueOn: "2025-06-30",
        status: "PAGO",
      },
      {
        number: 3002,
        installment: "2/3",
        amountCents: 45_000,
        dueOn: "2026-12-20",
        status: "EM_ABERTO",
      },
    ];

    it("lists the old receivables once, with the source tag and sentence", async () => {
      respondWith(profileWith({ spreadsheetReceivables: oldReceivables }));
      renderProfile();
      await title();

      const section = screen.getByRole("region", { name: "Títulos antigos" });
      const table = within(section).getByRole("table", {
        name: "Títulos antigos",
      });
      const [, first] = within(table).getAllByRole("row");
      expect(within(first).getByText("3001")).toBeInTheDocument();
      expect(within(first).getByText("R$ 1.200,00")).toBeInTheDocument();
      expect(cellOf(first, OLD_DUE_ON)).toHaveTextContent("30/06/2025");
      expect(within(first).getByText("Pago")).toBeInTheDocument();
      expect(within(table).getAllByText("fonte: planilha")).toHaveLength(2);
      expect(
        within(section).getByText("fonte: planilha, exportada em 06/11/2026"),
      ).toBeInTheDocument();
      expect(screen.getAllByText("3001")).toHaveLength(1);
    });

    // Task owner, 2026-12-04: below 1024 px the "Vencimento" column goes away,
    // so the due date shows under the number (the CSS hides it from 1024 px).
    it("also shows the due date under each old receivable number, for small screens", async () => {
      respondWith(profileWith({ spreadsheetReceivables: oldReceivables }));
      renderProfile();
      await title();

      const table = screen.getByRole("table", { name: "Títulos antigos" });
      const [, first, second] = within(table).getAllByRole("row");
      expect(numberOf(first)).toHaveTextContent("3001");
      expect(
        within(numberOf(first)).getByText("30/06/2025"),
      ).toBeInTheDocument();
      expect(
        within(numberOf(second)).getByText("20/12/2026"),
      ).toBeInTheDocument();
    });

    it.each([
      ["PAGO", "Pago"],
      ["EM_ABERTO", "Em aberto"],
      ["VENCIDO", "Vencido"],
      ["ESTORNADO", "Estornado"],
    ])("shows the status %s as %s", async (status, word) => {
      respondWith(
        profileWith({
          spreadsheetReceivables: [{ ...oldReceivables[0], status }],
        }),
      );
      renderProfile();
      await title();

      const table = screen.getByRole("table", { name: "Títulos antigos" });
      expect(within(table).getByText(word)).toBeInTheDocument();
    });

    it("shows an unknown status as the API sends it", async () => {
      respondWith(
        profileWith({
          spreadsheetReceivables: [
            { ...oldReceivables[0], status: "RENEGOCIADO" },
          ],
        }),
      );
      renderProfile();
      await title();

      const table = screen.getByRole("table", { name: "Títulos antigos" });
      expect(within(table).getByText("RENEGOCIADO")).toBeInTheDocument();
    });

    it("says the export date is still to be confirmed when the API has none", async () => {
      respondWith(
        profileWith({
          spreadsheetReceivables: oldReceivables,
          spreadsheetExportedOn: null,
        }),
      );
      renderProfile();
      await title();

      expect(
        screen.getByText("fonte: planilha · data da exportação a confirmar"),
      ).toBeInTheDocument();
    });

    it("puts the sentence with the overdue receivables when only they come from the spreadsheet", async () => {
      respondWith(
        profileWith({ overdueReceivables: [overdueFromSpreadsheet] }),
      );
      renderProfile();
      await title();

      expect(
        screen.queryByRole("region", { name: "Títulos antigos" }),
      ).not.toBeInTheDocument();
      const overdue = screen.getByRole("region", { name: "Títulos vencidos" });
      expect(
        within(overdue).getByText("fonte: planilha, exportada em 06/11/2026"),
      ).toBeInTheDocument();
    });

    it("shows no section and no sentence without spreadsheet receivables", async () => {
      respondWith(maracatuProfile);
      renderProfile();
      await title();

      expect(
        screen.queryByRole("region", { name: "Títulos antigos" }),
      ).not.toBeInTheDocument();
      expect(screen.queryByText(/fonte: planilha/)).not.toBeInTheDocument();
    });
  });

  describe("new order", () => {
    it.each(["SELLER", "SALES_MANAGER"] as const)(
      "lets %s start an order for an active customer",
      async (role) => {
        respondWith(maracatuProfile);
        const { onStartOrder, user } = renderProfile({ role });
        await title();

        await user.click(screen.getByRole("button", { name: "Novo pedido" }));

        expect(onStartOrder).toHaveBeenCalledWith("C0001");
      },
    );

    it.each([
      [
        "BLOQUEADO",
        "SELLER",
        "Está bloqueado no ERP. Fale com o financeiro.",
        "Cliente bloqueado no ERP",
      ],
      [
        "INATIVO",
        "SALES_MANAGER",
        "Está inativo no ERP. Fale com o financeiro.",
        "Cliente inativo no ERP",
      ],
    ] as const)(
      "warns once that a %s customer cannot buy (%s) and disables the button with the reason",
      async (status, role, notice, reason) => {
        respondWith(profileWith({ customer: { status } }));
        const { onStartOrder, user } = renderProfile({ role });
        await title();

        const alert = screen.getByRole("alert");
        expect(within(alert).getByText(NOTICE_TITLE)).toBeInTheDocument();
        expect(within(alert).getByText(notice)).toBeInTheDocument();
        expect(
          screen.getAllByText(
            new RegExp(
              `${status === "BLOQUEADO" ? "bloqueado" : "inativo"} no ERP\\.`,
            ),
          ),
        ).toHaveLength(1);
        const button = screen.getByRole("button", { name: "Novo pedido" });
        expect(button).toHaveAttribute("aria-disabled", "true");
        expect(button).toHaveAccessibleDescription(reason);

        await user.click(button);
        expect(onStartOrder).not.toHaveBeenCalled();
      },
    );

    it("treats a status other than ATIVO as not active (RN-02)", async () => {
      respondWith(profileWith({ customer: { status: "SUSPENSO" } }));
      const { onStartOrder, user } = renderProfile();
      await title();

      const button = screen.getByRole("button", { name: "Novo pedido" });
      expect(button).toHaveAttribute("aria-disabled", "true");
      await user.click(button);
      expect(onStartOrder).not.toHaveBeenCalled();
    });

    it("tells finance why without asking it to talk to finance", async () => {
      respondWith(profileWith({ customer: { status: "BLOQUEADO" } }));
      renderProfile({ role: "FINANCE" });
      await title();

      const alert = screen.getByRole("alert");
      expect(
        within(alert).getByText("Está bloqueado no ERP."),
      ).toBeInTheDocument();
      expect(alert).not.toHaveTextContent("Fale com o financeiro");
    });

    it("shows no notice for an active customer", async () => {
      respondWith(maracatuProfile);
      renderProfile();
      await title();

      expect(screen.queryByText(NOTICE_TITLE)).not.toBeInTheDocument();
    });

    it("does not show the button to finance", async () => {
      respondWith(maracatuProfile);
      renderProfile({ role: "FINANCE" });
      await title();

      expect(
        screen.queryByRole("button", { name: "Novo pedido" }),
      ).not.toBeInTheDocument();
    });
  });

  describe("unavailable API", () => {
    it("offers to try again when the profile cannot be read", async () => {
      let calls = 0;
      server.use(
        http.get(SYNC_STATUS_URL, () =>
          HttpResponse.json({ lastSuccessfulSyncAt: null }),
        ),
        http.get(profileUrl("C0001"), () => {
          calls += 1;
          return calls <= 2
            ? new HttpResponse(null, { status: 503 })
            : HttpResponse.json(maracatuProfile);
        }),
      );
      const { user } = renderProfile();

      expect(
        await screen.findByText(
          "Não foi possível abrir a ficha agora. Tente de novo.",
          {},
          { timeout: 5_000 },
        ),
      ).toBeInTheDocument();
      await user.click(screen.getByRole("button", { name: "Tentar de novo" }));

      expect(await title()).toHaveTextContent("Construtora Maracatu Ltda");
    });
  });

  describe("not found", () => {
    it("says the customer was not found and links back to the search", async () => {
      server.use(
        http.get(SYNC_STATUS_URL, () =>
          HttpResponse.json({ lastSuccessfulSyncAt: null }),
        ),
        http.get(
          profileUrl("C0099"),
          () => new HttpResponse(null, { status: 404 }),
        ),
      );
      renderProfile({ code: "C0099" });

      expect(
        await screen.findByText("Cliente não encontrado"),
      ).toBeInTheDocument();
      expect(
        screen.getByRole("link", { name: "Voltar para a busca" }),
      ).toHaveAttribute("href", "/clientes");
    });
  });

  // Spec: customer-risk — "Risk in the customer profile" (S3-07).
  describe("churn risk", () => {
    it("shows the band and each reason when the API sends a risk", async () => {
      respondWith({
        ...maracatuProfile,
        risk: {
          band: "MEDIUM",
          reasons: [
            {
              code: "SILENCE_ABOVE_HABIT",
              text: "Compra a cada 14 dias e está há 40 sem comprar.",
            },
            {
              code: "OVERDUE_OPEN",
              text: "Tem R$ 800,00 vencidos há 20 dias.",
            },
          ],
          highSince: null,
          calculatedAt: "2026-12-14T09:15:00.000Z",
        },
      });
      renderProfile();

      const risk = within(
        await screen.findByRole("region", {
          name: "Risco de parar de comprar",
        }),
      );
      expect(risk.getByText("Risco médio")).toBeInTheDocument();
      expect(
        risk.getByText("Compra a cada 14 dias e está há 40 sem comprar."),
      ).toBeInTheDocument();
      expect(
        risk.getByText("Tem R$ 800,00 vencidos há 20 dias."),
      ).toBeInTheDocument();
      expect(risk.getByText(/Calculado em 14\/12\/2026/)).toBeInTheDocument();
    });

    it("shows the failure when the risk calculation time is not a date", async () => {
      respondWith({
        ...maracatuProfile,
        risk: {
          band: "HIGH",
          reasons: [],
          highSince: "2026-12-07",
          calculatedAt: "segunda",
        },
      });
      renderProfile();

      // The profile retries once before the failure, as in the 503 case.
      expect(
        await screen.findByText("Ficha indisponível", {}, { timeout: 5_000 }),
      ).toBeInTheDocument();
    });

    it.each([
      ["null", { ...maracatuProfile, risk: null }],
      ["absent", maracatuProfile],
    ])("shows no risk block when the risk is %s", async (_, body) => {
      respondWith(body);
      renderProfile();

      expect(
        await screen.findByRole("heading", { level: 1 }),
      ).toBeInTheDocument();
      expect(
        screen.queryByRole("region", { name: "Risco de parar de comprar" }),
      ).not.toBeInTheDocument();
    });
  });
});
