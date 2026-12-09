import { render, screen } from "@testing-library/react";
import { StrictMode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { setErrorReporter } from "@/shared/lib/report-error";

import { SituationBadge } from "../components/situation-badge";

import {
  beloJardim,
  ipojuca,
  palmares,
  palmaresRenewed,
  surubim,
} from "./contracts-fixtures";

// Spec: contracts — "Situation badge".
describe("SituationBadge", () => {
  const reporter = vi.fn();
  let restoreReporter: () => void;

  beforeEach(() => {
    reporter.mockReset();
    restoreReporter = setErrorReporter(reporter);
  });

  afterEach(() => {
    restoreReporter();
  });

  const toneOf = (label: string) =>
    screen.getByText(label).closest("[data-tone]")?.getAttribute("data-tone");

  it.each([
    ["ON_TRACK", surubim, "Em dia", "neutral"],
    ["NOTICE_DUE", palmares, "Avisar até 30/12/2026", "attention"],
    ["NOTICE_OVERDUE", ipojuca, "Prazo de aviso vencido", "error"],
    ["EXPIRED", beloJardim, "Vencido", "error"],
    ["AUTO_RENEWED", palmaresRenewed, "Renovado automaticamente", "info"],
  ])(
    "shows %s with the API label as a dot and word",
    (_code, contract, label, tone) => {
      render(<SituationBadge contract={contract} />);

      expect(toneOf(label)).toBe(tone);
      expect(
        screen
          .getByText(label)
          .closest("[data-tone]")
          ?.querySelectorAll('[aria-hidden="true"]'),
      ).toHaveLength(1);
      expect(reporter).not.toHaveBeenCalled();
    },
  );

  it("shows the new period under a renewed contract", () => {
    render(<SituationBadge contract={palmaresRenewed} />);

    expect(
      screen.getByText("Novo período: 01/03/2027 a 29/02/2028"),
    ).toBeInTheDocument();
  });

  it.each([palmares, surubim, ipojuca, beloJardim])(
    "shows no period for $situation.code",
    (contract) => {
      render(<SituationBadge contract={contract} />);

      expect(screen.queryByText(/Novo período/)).not.toBeInTheDocument();
    },
  );

  it("shows an unknown code with the API label, neutral, and records it once", () => {
    const unknown = {
      ...surubim,
      situation: { code: "UNDER_REVIEW", label: "Em análise" },
    };
    const list = (
      <StrictMode>
        <SituationBadge contract={unknown} />
        <SituationBadge contract={unknown} />
      </StrictMode>
    );

    const { rerender } = render(list);
    rerender(list);

    expect(screen.getAllByText("Em análise")).toHaveLength(2);
    expect(
      screen.getAllByText("Em análise")[0]?.closest("[data-tone]"),
    ).toHaveAttribute("data-tone", "neutral");
    expect(reporter).toHaveBeenCalledTimes(1);
    const [error, context] = reporter.mock.calls[0] as [Error, unknown];
    expect(error.message).toBe("Unknown contract situation.");
    expect(context).toEqual({ code: "UNDER_REVIEW" });
  });

  it("records a code that does not look like one as invalid", () => {
    render(
      <SituationBadge
        contract={{
          ...surubim,
          situation: { code: "cliente 12.345.678/0001-90", label: "?" },
        }}
      />,
    );

    expect(reporter.mock.calls[0]?.[1]).toEqual({ code: "invalid" });
  });
});
