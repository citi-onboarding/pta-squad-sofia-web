import { QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { delay, http, HttpResponse } from "msw";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";

import { createApiClient } from "@/shared/lib/api/create-client";
import { createQueryClient } from "@/shared/lib/query/create-query-client";
import { server } from "@/shared/testing/msw/server";

import { ContractNotices } from "../components/contract-notices";

import { API_URL, contractList, ipojuca, sobral } from "./contracts-fixtures";

// Spec: contracts — "Contract notices for the manager", "Handling a notice"
// and "Notice states". MSW only answers HTTP; the component and its queries
// are real.
const NOTICES_URL = `${API_URL}/api/v1/contracts/notices`;
const handledUrl = (id: string) =>
  `${API_URL}/api/v1/contracts/${id}/notice-handled`;

function open() {
  const client = createApiClient({ baseUrl: API_URL });
  render(
    <QueryClientProvider client={createQueryClient()}>
      <MemoryRouter>
        <ContractNotices client={client} />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  return userEvent.setup();
}

const block = () => screen.getByRole("region", { name: "Avisos de contrato" });
const noticeOf = (customer: string) =>
  within(block())
    .getAllByRole("listitem")
    .find((item) => item.textContent?.includes(customer));

function problem(status: number, code?: string) {
  return HttpResponse.json(
    { type: "about:blank", title: "Error", status, code },
    { status, headers: { "content-type": "application/problem+json" } },
  );
}

describe("ContractNotices", () => {
  it("lists each notice with customer, number and situation", async () => {
    server.use(
      http.get(NOTICES_URL, () =>
        HttpResponse.json(contractList([ipojuca, sobral])),
      ),
    );
    open();

    expect(
      await screen.findByText("Construções Ipojuca S.A."),
    ).toBeInTheDocument();
    const ipojucaNotice = noticeOf("Ipojuca")!;
    expect(ipojucaNotice).toHaveTextContent("CF-2025-019");
    expect(ipojucaNotice).toHaveTextContent("Prazo de aviso vencido");
    expect(noticeOf("Sobral")).toHaveTextContent("Avisar até 15/12/2026");
    expect(
      within(block()).getAllByRole("button", { name: /Marcar como tratado/ }),
    ).toHaveLength(2);
  });

  it("links to the contracts", async () => {
    server.use(
      http.get(NOTICES_URL, () => HttpResponse.json(contractList([ipojuca]))),
    );
    open();

    await screen.findByText("Construções Ipojuca S.A.");
    expect(
      within(block()).getByRole("link", { name: "Ver contratos" }),
    ).toHaveAttribute("href", "/contratos");
  });

  it("calls the right route and drops the handled notice", async () => {
    let pending = [ipojuca, sobral];
    let handledCalls = 0;
    server.use(
      http.get(NOTICES_URL, () => HttpResponse.json(contractList(pending))),
      http.post(handledUrl(ipojuca.id), () => {
        handledCalls += 1;
        pending = [sobral];
        return new HttpResponse(null, { status: 204 });
      }),
    );
    const user = open();

    await screen.findByText("Construções Ipojuca S.A.");
    await user.click(
      within(noticeOf("Ipojuca")!).getByRole("button", {
        name: /Marcar como tratado/,
      }),
    );

    await waitFor(() =>
      expect(
        screen.queryByText("Construções Ipojuca S.A."),
      ).not.toBeInTheDocument(),
    );
    expect(handledCalls).toBe(1);
    expect(screen.getByText("Construções Sobral S.A.")).toBeInTheDocument();
  });

  it("disables the button while the call runs", async () => {
    server.use(
      http.get(NOTICES_URL, () => HttpResponse.json(contractList([ipojuca]))),
      http.post(handledUrl(ipojuca.id), async () => {
        await delay(150);
        return new HttpResponse(null, { status: 204 });
      }),
    );
    const user = open();

    await screen.findByText("Construções Ipojuca S.A.");
    const button = screen.getByRole("button", { name: /Marcar como tratado/ });
    await user.click(button);

    expect(button).toBeDisabled();
  });

  it("says the notice was already handled on a 409 and reloads", async () => {
    let pending = [ipojuca, sobral];
    server.use(
      http.get(NOTICES_URL, () => HttpResponse.json(contractList(pending))),
      http.post(handledUrl(ipojuca.id), () => {
        pending = [sobral];
        return problem(409, "contract_notice_not_pending");
      }),
    );
    const user = open();

    await screen.findByText("Construções Ipojuca S.A.");
    await user.click(
      within(noticeOf("Ipojuca")!).getByRole("button", {
        name: /Marcar como tratado/,
      }),
    );

    expect(
      await screen.findByText("Este aviso já foi tratado."),
    ).toBeInTheDocument();
    await waitFor(() =>
      expect(
        screen.queryByText("Construções Ipojuca S.A."),
      ).not.toBeInTheDocument(),
    );
  });

  it("shows a message and keeps the notice when handling fails", async () => {
    server.use(
      http.get(NOTICES_URL, () => HttpResponse.json(contractList([ipojuca]))),
      http.post(handledUrl(ipojuca.id), () => problem(500)),
    );
    const user = open();

    await screen.findByText("Construções Ipojuca S.A.");
    await user.click(
      screen.getByRole("button", { name: /Marcar como tratado/ }),
    );

    expect(
      await screen.findByText(
        "Não foi possível marcar como tratado. Tente de novo.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByText("Construções Ipojuca S.A.")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Marcar como tratado/ }),
    ).toBeEnabled();
  });

  it("says there is no notice when the list is empty", async () => {
    server.use(
      http.get(NOTICES_URL, () => HttpResponse.json(contractList([]))),
    );
    open();

    expect(
      await screen.findByText("Nenhum aviso de contrato pendente."),
    ).toBeInTheDocument();
  });

  it("shows a loading state before the answer", async () => {
    server.use(
      http.get(NOTICES_URL, async () => {
        await delay(100);
        return HttpResponse.json(contractList([]));
      }),
    );
    open();

    expect(block()).toHaveAttribute("aria-busy", "true");
    await screen.findByText("Nenhum aviso de contrato pendente.");
    expect(block()).not.toHaveAttribute("aria-busy", "true");
  });

  it("shows an error and asks again on 'Tentar de novo'", async () => {
    let calls = 0;
    server.use(
      http.get(NOTICES_URL, () => {
        calls += 1;
        return calls === 1
          ? problem(500)
          : HttpResponse.json(contractList([sobral]));
      }),
    );
    const user = open();

    await user.click(
      await screen.findByRole("button", { name: "Tentar de novo" }),
    );

    expect(
      await screen.findByText("Construções Sobral S.A."),
    ).toBeInTheDocument();
    expect(calls).toBe(2);
  });
});
