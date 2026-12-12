import { QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";

import { createApiClient } from "@/shared/lib/api/create-client";
import { createQueryClient } from "@/shared/lib/query/create-query-client";
import { server } from "@/shared/testing/msw/server";

import type { UserRole } from "@/features/auth/types/session";
import {
  API_URL,
  contractList,
  ipojuca,
} from "@/features/contracts/__tests__/contracts-fixtures";

import { SessionUserContext } from "../session-user";
import { RoleHomePage } from "./role-home-page";

// Spec: contracts — "Contract notices for the manager": only the manager sees
// the block, and nobody else calls the notices route.
const NOTICES_URL = `${API_URL}/api/v1/contracts/notices`;

function open(role: UserRole) {
  const calls: string[] = [];
  server.use(
    http.get(NOTICES_URL, ({ request }) => {
      calls.push(request.url);
      return HttpResponse.json(contractList([ipojuca]));
    }),
    http.get(`${API_URL}/api/v1/orders/blocked-summary`, () =>
      HttpResponse.json({ count: 0, totalCents: 0, bySeller: [] }),
    ),
  );
  render(
    <QueryClientProvider client={createQueryClient()}>
      <MemoryRouter>
        <SessionUserContext.Provider
          value={{
            id: "00000000-0000-4000-8000-000000000001",
            name: "Pessoa Inventada",
            email: "pessoa@example.com",
            role,
          }}
        >
          <RoleHomePage apiClient={createApiClient({ baseUrl: API_URL })} />
        </SessionUserContext.Provider>
      </MemoryRouter>
    </QueryClientProvider>,
  );
  return calls;
}

describe("RoleHomePage contract notices", () => {
  it("shows the notices to the sales manager", async () => {
    open("SALES_MANAGER");

    expect(
      await screen.findByText("Construções Ipojuca S.A."),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("region", { name: "Avisos de contrato" }),
    ).toBeInTheDocument();
  });

  it.each(["SELLER", "FINANCE"] as const)(
    "shows nothing and calls nothing for %s",
    async (role) => {
      const calls = open(role);

      // The home can render or redirect (S3-12); either way nothing shows.
      await new Promise((resolve) => setTimeout(resolve, 300));
      expect(
        screen.queryByRole("region", { name: "Avisos de contrato" }),
      ).not.toBeInTheDocument();
      expect(calls).toEqual([]);
    },
  );
});
