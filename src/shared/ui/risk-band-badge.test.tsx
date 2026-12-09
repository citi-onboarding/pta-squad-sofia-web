import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { RiskBandBadge } from "./risk-band-badge";

describe("RiskBandBadge", () => {
  it.each([
    ["HIGH", "Risco alto", "text-status-error-ink"],
    ["MEDIUM", "Risco médio", "text-status-attention-ink"],
  ] as const)("shows %s as %s", (band, label, word) => {
    render(<RiskBandBadge band={band} />);

    expect(screen.getByText(label)).toHaveClass(word);
  });
});
