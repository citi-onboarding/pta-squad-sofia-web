import { QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";

import { createApiClient } from "@/shared/lib/api/create-client";
import { createQueryClient } from "@/shared/lib/query/create-query-client";
import { server } from "@/shared/testing/msw/server";

import { OrderEditor } from "../components/order-editor";

import {
  API_URL,
  ORDER_ID,
  draftWithCabo,
  orderUrl,
  orderWith,
  problem,
} from "./order-fixtures";

// Spec: orders — "Cancelling a draft".

function setup(
  answer: () => Response = () =>
    HttpResponse.json(orderWith({ status: "CANCELLED" })),
) {
  const bodies: unknown[] = [];
  let reads = 0;
  server.use(
    http.get(orderUrl(), () => {
      reads += 1;
      return HttpResponse.json(draftWithCabo);
    }),
    http.post(`${orderUrl()}/cancel`, async ({ request }) => {
      bodies.push(await request.json());
      return answer();
    }),
  );
  const onCancelled = vi.fn();
  const user = userEvent.setup();

  render(
    <QueryClientProvider client={createQueryClient()}>
      <OrderEditor
        client={createApiClient({ baseUrl: API_URL })}
        orderId={ORDER_ID}
        onCancelled={onCancelled}
      />
    </QueryClientProvider>,
  );

  return { user, bodies, onCancelled, reads: () => reads };
}

async function openCancellation(user: ReturnType<typeof userEvent.setup>) {
  await user.click(
    await screen.findByRole("button", { name: "Cancelar rascunho" }),
  );
  return screen.getByRole("textbox", { name: "Motivo do cancelamento" });
}

describe("cancelling a draft", () => {
  it("asks for the reason", async () => {
    const { user } = setup();

    const reason = await openCancellation(user);

    expect(reason).toHaveFocus();
    expect(
      screen.getByRole("button", { name: "Confirmar cancelamento" }),
    ).toBeInTheDocument();
  });

  it.each(["", "   "])(
    "refuses the reason %j before any request",
    async (text) => {
      const { user, bodies } = setup();

      const reason = await openCancellation(user);
      if (text) await user.type(reason, text);
      await user.click(
        screen.getByRole("button", { name: "Confirmar cancelamento" }),
      );

      expect(bodies).toEqual([]);
      expect(reason).toHaveAttribute("aria-invalid", "true");
      expect(reason).toHaveAccessibleDescription(
        "Informe o motivo do cancelamento",
      );
    },
  );

  it("sends the reason and hands the customer code to the page", async () => {
    const { user, bodies, onCancelled } = setup();

    const reason = await openCancellation(user);
    await user.type(reason, "Cliente desistiu{Enter}");

    await waitFor(() => expect(onCancelled).toHaveBeenCalledWith("C0001"));
    expect(bodies).toEqual([{ reason: "Cliente desistiu" }]);
  });

  it("shows why the API refused and reloads the order", async () => {
    const { user, onCancelled, reads } = setup(() =>
      HttpResponse.json(problem(409, "not_draft"), { status: 409 }),
    );

    const reason = await openCancellation(user);
    const readsBefore = reads();
    await user.type(reason, "Cliente desistiu{Enter}");

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Só o rascunho pode ser editado",
    );
    await waitFor(() => expect(reads()).toBeGreaterThan(readsBefore));
    expect(onCancelled).not.toHaveBeenCalled();
  });

  it("goes back without cancelling", async () => {
    const { user, bodies } = setup();

    await openCancellation(user);
    await user.click(screen.getByRole("button", { name: "Voltar" }));

    expect(
      screen.queryByRole("textbox", { name: "Motivo do cancelamento" }),
    ).not.toBeInTheDocument();
    expect(bodies).toEqual([]);
  });

  it("has no orange button while confirming", async () => {
    const { user } = setup();

    await openCancellation(user);

    for (const button of screen.getAllByRole("button")) {
      expect(button.className).not.toMatch(/\bbg-accent\b/);
    }
  });
});
