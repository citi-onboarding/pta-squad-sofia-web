import { QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import {
  API_URL,
  auditEvents,
  client,
} from "@/features/access/__tests__/access-fixtures";
import { createQueryClient } from "@/shared/lib/query/create-query-client";
import { server } from "@/shared/testing/msw/server";

import { AuditPage } from "./audit-page";

// Spec: access — "User audit screen".
function show() {
  render(
    <QueryClientProvider client={createQueryClient()}>
      <AuditPage apiClient={client} />
    </QueryClientProvider>,
  );
}

describe("AuditPage", () => {
  it("lists the events under the heading Auditoria", async () => {
    server.use(
      http.get(`${API_URL}/api/v1/admin/audit-events`, () =>
        HttpResponse.json({ events: auditEvents }),
      ),
    );

    show();

    expect(
      screen.getByRole("heading", { level: 1, name: "Auditoria" }),
    ).toBeInTheDocument();
    expect(await screen.findByText("Perfil alterado")).toBeInTheDocument();
  });

  it("says when the events cannot be read and offers to try again", async () => {
    server.use(
      http.get(`${API_URL}/api/v1/admin/audit-events`, () =>
        HttpResponse.json({ status: 500 }, { status: 500 }),
      ),
    );

    show();

    expect(
      await screen.findByRole("button", { name: "Tentar de novo" }),
    ).toBeInTheDocument();
  });
});
