import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { AuditTable } from "../components/audit-table";
import { auditEvents } from "./access-fixtures";
import type { AuditEvent } from "../types/audit-event";

// Spec: access — "User audit screen".
const events = auditEvents as AuditEvent[];

function show(rows: AuditEvent[] = events, loading = false) {
  render(<AuditTable events={rows} loading={loading} />);
}

const rowOf = (text: RegExp) => screen.getByRole("row", { name: text });

describe("AuditTable", () => {
  it("lists the events in the order received with when, actor, target and action", () => {
    show();

    const rows = screen.getAllByRole("row").slice(1);
    expect(rows).toHaveLength(2);
    const first = within(rows[0]!);
    expect(first.getByText("10/12/2026 11:30")).toBeInTheDocument();
    expect(first.getByText("Admin Fictício")).toBeInTheDocument();
    expect(first.getByText("Vendedora Fictícia")).toBeInTheDocument();
    expect(first.getByText("Perfil alterado")).toBeInTheDocument();
  });

  // The detail is also under the action, for the phone, where its column leaves.
  it("shows the old and the new role of a role event", () => {
    show();

    expect(
      within(rowOf(/Perfil alterado/)).getAllByText(
        "Perfil: Vendedor → Financeiro",
      ),
    ).not.toHaveLength(0);
  });

  it("shows the old and the new status of a deactivation and a reactivation", () => {
    show([
      {
        ...events[0]!,
        id: "00000000-0000-4000-8000-0000000000d1",
        action: "DEACTIVATED",
        before: { active: true },
        after: { active: false },
      },
      {
        ...events[0]!,
        id: "00000000-0000-4000-8000-0000000000d2",
        action: "REACTIVATED",
        before: { active: false },
        after: { active: true },
      },
    ]);

    expect(screen.getAllByText("Situação: Ativo → Inativo")).not.toHaveLength(
      0,
    );
    expect(screen.getAllByText("Situação: Inativo → Ativo")).not.toHaveLength(
      0,
    );
  });

  it("shows only the names of the fields of a profile change", () => {
    show();

    const row = within(rowOf(/Dados alterados/));
    expect(
      row.getAllByText("Campos: e-mail, vendedor do ERP"),
    ).not.toHaveLength(0);
    expect(row.getByText("Usuário removido")).toBeInTheDocument();
  });

  it.each([
    ["USER_CREATED", "Usuário criado"],
    ["PASSWORD_RESET", "Nova senha temporária"],
  ] as const)("names the action %s as %s", (action, label) => {
    show([{ ...events[0]!, action, before: null, after: null }]);

    expect(screen.getByText(label)).toBeInTheDocument();
  });

  it("says when there are no events", () => {
    show([]);

    expect(screen.getByText("Nenhum evento registrado")).toBeInTheDocument();
  });
});
