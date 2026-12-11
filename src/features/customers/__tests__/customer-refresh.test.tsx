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

import {
  API_URL,
  SYNC_STATUS_URL,
  maracatuProfile,
  profileUrl,
  profileWith,
} from "./customer-fixtures";

// Spec: customers — "Refresh the customer now" and "Refresh refused or ERP
// unavailable".

const REFRESH_URL = `${profileUrl("C0001")}/refresh`;
// 13:00Z is 10:00 in Recife; 17:25Z is 14:25.
const shownProfile = { ...maracatuProfile, dataAsOf: "2026-12-11T13:00:00Z" };
const refreshedProfile = {
  ...profileWith({ credit: { availableCreditCents: 2_320_000 } }),
  refreshedAt: "2026-12-11T17:25:00Z",
  dataAsOf: "2026-12-11T17:25:00Z",
};

function respondWith(profile: JsonBodyType) {
  server.use(
    http.get(SYNC_STATUS_URL, () =>
      HttpResponse.json({ lastSuccessfulSyncAt: "2026-12-01T14:00:00Z" }),
    ),
    http.get(profileUrl("C0001"), () => HttpResponse.json(profile)),
  );
}

function refreshAnswers(status: number, body: JsonBodyType) {
  server.use(
    http.post(REFRESH_URL, () =>
      HttpResponse.json(body, {
        status,
        headers:
          status === 200 ? {} : { "Content-Type": "application/problem+json" },
      }),
    ),
  );
}

async function renderProfile() {
  render(
    <MemoryRouter>
      <QueryClientProvider client={createQueryClient()}>
        <CustomerProfile
          client={createApiClient({ baseUrl: API_URL })}
          code="C0001"
          role="SELLER"
          onStartOrder={vi.fn()}
        />
      </QueryClientProvider>
    </MemoryRouter>,
  );
  const credit = await screen.findByRole("region", { name: "Crédito" });
  return { credit, user: userEvent.setup() };
}

function refreshButton() {
  return screen.getByRole("button", { name: /Atualizar agora|Atualizando/ });
}

describe("refresh the customer now", () => {
  it("shows the time of the profile data next to the button", async () => {
    respondWith(shownProfile);
    const { credit } = await renderProfile();

    expect(
      within(credit).getByText("Atualizado em 11/12/2026, 10:00"),
    ).toBeInTheDocument();
    expect(
      within(credit).getByRole("button", { name: "Atualizar agora" }),
    ).toBeEnabled();
  });

  it("falls back to the last sync when the API sends no data time", async () => {
    respondWith(maracatuProfile);
    const { credit } = await renderProfile();

    expect(
      await within(credit).findByText("Atualizado em 01/12/2026, 11:00"),
    ).toBeInTheDocument();
  });

  it("disables the button while the refresh runs", async () => {
    respondWith(shownProfile);
    let answer: () => void = () => undefined;
    server.use(
      http.post(
        REFRESH_URL,
        () =>
          new Promise<Response>((resolve) => {
            answer = () => resolve(HttpResponse.json(refreshedProfile));
          }),
      ),
    );
    const { user } = await renderProfile();

    await user.click(refreshButton());

    expect(refreshButton()).toBeDisabled();
    expect(refreshButton()).toHaveTextContent("Atualizando…");
    answer();
    expect(
      await screen.findByRole("button", { name: "Atualizar agora" }),
    ).toBeEnabled();
  });

  it("shows the new data and the new time", async () => {
    respondWith(shownProfile);
    refreshAnswers(200, refreshedProfile);
    const { credit, user } = await renderProfile();

    await user.click(refreshButton());

    expect(
      await within(credit).findByText("Atualizado em 11/12/2026, 14:25"),
    ).toBeInTheDocument();
    expect(screen.getByText("R$ 23.200,00")).toBeInTheDocument();
    expect(screen.queryByText("R$ 22.000,00")).not.toBeInTheDocument();
  });
});

describe("refresh refused or ERP unavailable", () => {
  it.each([
    [429, "Este cliente foi atualizado há menos de 1 minuto."],
    [503, "O ERP não respondeu. Os dados abaixo são de 11/12/2026 10:00."],
  ])(
    "shows the message of a %i and keeps the previous data",
    async (status, detail) => {
      respondWith(shownProfile);
      refreshAnswers(status, {
        type: "about:blank",
        title: "Refused",
        status,
        detail,
      });
      const { credit, user } = await renderProfile();

      await user.click(refreshButton());

      expect(await screen.findByText(detail)).toBeInTheDocument();
      expect(screen.getByText("R$ 22.000,00")).toBeInTheDocument();
      expect(
        within(credit).getByText("Atualizado em 11/12/2026, 10:00"),
      ).toBeInTheDocument();
      expect(refreshButton()).toBeEnabled();
    },
  );

  it("shows a fixed message for any other failure", async () => {
    respondWith(shownProfile);
    refreshAnswers(500, {
      type: "about:blank",
      title: "Internal Server Error",
      status: 500,
      detail: "An unexpected error occurred.",
    });
    const { user } = await renderProfile();

    await user.click(refreshButton());

    expect(
      await screen.findByText(
        "Não foi possível atualizar agora. Tente de novo.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByText("R$ 22.000,00")).toBeInTheDocument();
  });
});
