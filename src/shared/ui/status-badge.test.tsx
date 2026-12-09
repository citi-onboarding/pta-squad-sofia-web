import { render, screen } from "@testing-library/react";
import { StrictMode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { setErrorReporter } from "@/shared/lib/report-error";

import { StatusBadge } from "./status-badge";

// The badge remembers which unknown statuses it reported, so each test uses its own.
describe("StatusBadge", () => {
  const reporter = vi.fn();
  let restoreReporter: () => void;

  beforeEach(() => {
    reporter.mockReset();
    restoreReporter = setErrorReporter(reporter);
  });

  afterEach(() => {
    restoreReporter();
  });

  it.each([
    ["DRAFT", "Rascunho", "neutral"],
    ["SENDING", "Enviando", "info"],
    ["SENT_TO_ERP", "Enviado ao ERP", "info"],
    ["INVOICED", "Faturado", "ok"],
    ["SEND_ERROR", "Erro de envio", "error"],
    ["REJECTED_BY_ERP", "Recusado pelo ERP", "error"],
    ["CREDIT_BLOCKED", "Bloqueado por crédito", "attention"],
    ["AWAITING_FINANCE", "Aguardando financeiro", "attention"],
    ["APPROVED", "Aprovado", "info"],
    ["REFUSED", "Recusado pelo financeiro", "error"],
    ["CANCELLED", "Cancelado", "closed"],
  ])("shows %s as a dot and the word %s", (status, label, tone) => {
    render(<StatusBadge status={status} />);

    const badge = screen.getByText(label).closest("[data-tone]");
    expect(badge).toHaveAttribute("data-tone", tone);
    expect(badge?.querySelectorAll('[aria-hidden="true"]')).toHaveLength(1);
    expect(badge).toHaveTextContent(new RegExp(`^${label}$`));
    expect(reporter).not.toHaveBeenCalled();
  });

  it("shows an unknown status in the neutral tone and keeps the screen working", () => {
    render(
      <main>
        <h1>Pedidos</h1>
        <StatusBadge status="ON_HOLD" />
      </main>,
    );

    expect(screen.getByText("ON_HOLD").closest("[data-tone]")).toHaveAttribute(
      "data-tone",
      "neutral",
    );
    expect(screen.getByRole("heading")).toHaveTextContent("Pedidos");
    expect(reporter).toHaveBeenCalledTimes(1);
  });

  it("records an unknown status once for a list with 50 orders", () => {
    const list = Array.from({ length: 50 }, (_, index) => (
      <StatusBadge key={index} status="UNDER_REVIEW" />
    ));

    const { rerender } = render(<StrictMode>{list}</StrictMode>);
    rerender(<StrictMode>{list}</StrictMode>);

    expect(screen.getAllByText("UNDER_REVIEW")).toHaveLength(50);
    expect(reporter).toHaveBeenCalledTimes(1);
    const [error, context] = reporter.mock.calls[0] as [Error, unknown];
    expect(error.message).toBe("Unknown order status.");
    expect(context).toEqual({ status: "UNDER_REVIEW" });
  });

  it("records each different unknown status", () => {
    render(
      <>
        <StatusBadge status="PARTIAL_A" />
        <StatusBadge status="PARTIAL_B" />
      </>,
    );

    expect(reporter).toHaveBeenCalledTimes(2);
  });

  it.each(["toString", "constructor", "__proto__"])(
    "treats %s as an unknown status",
    (status) => {
      render(<StatusBadge status={status} />);

      expect(screen.getByText(status).closest("[data-tone]")).toHaveAttribute(
        "data-tone",
        "neutral",
      );
    },
  );

  it("records text that does not look like a code as invalid", () => {
    render(<StatusBadge status="cliente 12.345.678/0001-90" />);

    expect(reporter).toHaveBeenCalledTimes(1);
    expect(reporter.mock.calls[0]?.[1]).toEqual({ status: "invalid" });
  });

  it("records a code longer than 40 characters as invalid", () => {
    render(<StatusBadge status={"A".repeat(41)} />);

    expect(reporter.mock.calls[0]?.[1]).toEqual({ status: "invalid" });
  });

  it.each(["", "   "])(
    'shows "Sem status" for the empty status "%s"',
    (status) => {
      render(<StatusBadge status={status} />);

      expect(
        screen.getByText("Sem status").closest("[data-tone]"),
      ).toHaveAttribute("data-tone", "neutral");
    },
  );
});

// S3-03: an opt-in display for statuses that are not orders. Off by default:
// the cases above are the default behavior and stay unchanged.
describe("StatusBadge with a given display", () => {
  const reporter = vi.fn();
  let restoreReporter: () => void;

  beforeEach(() => {
    reporter.mockReset();
    restoreReporter = setErrorReporter(reporter);
  });

  afterEach(() => {
    restoreReporter();
  });

  it.each([
    ["Em dia", "neutral"],
    ["Avisar até 30/12/2026", "attention"],
    ["Prazo de aviso vencido", "error"],
    ["Renovado automaticamente", "info"],
  ] as const)(
    "shows %s as a dot and the word in the %s tone",
    (label, tone) => {
      render(<StatusBadge display={{ label, tone }} />);

      const badge = screen.getByText(label).closest("[data-tone]");
      expect(badge).toHaveAttribute("data-tone", tone);
      expect(badge?.querySelectorAll('[aria-hidden="true"]')).toHaveLength(1);
      expect(badge).toHaveTextContent(new RegExp(`^${label}$`));
    },
  );

  it("draws the same markup as an order status of the same tone and word", () => {
    const { container: order } = render(
      <StatusBadge status="CREDIT_BLOCKED" />,
    );
    const { container: given } = render(
      <StatusBadge
        display={{ label: "Bloqueado por crédito", tone: "attention" }}
      />,
    );

    expect(given.innerHTML).toBe(order.innerHTML);
  });

  it("does not look the word up among order statuses nor record it", () => {
    render(<StatusBadge display={{ label: "DRAFT", tone: "error" }} />);

    expect(screen.getByText("DRAFT").closest("[data-tone]")).toHaveAttribute(
      "data-tone",
      "error",
    );
    expect(reporter).not.toHaveBeenCalled();
  });
});
