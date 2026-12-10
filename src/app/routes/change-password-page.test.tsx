import { render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { describe, expect, it } from "vitest";

import { createApiClient } from "@/shared/lib/api/create-client";
import { server } from "@/shared/testing/msw/server";

import { SessionUserContext } from "../session-user";
import { ChangePasswordPage } from "./change-password-page";

// Spec: access — "Mandatory password change": after the change, the person
// reaches the home of their role.
const API_URL = "http://localhost:3001";

function setUp(mustChangePassword: boolean) {
  server.use(
    http.post(
      `${API_URL}/api/v1/auth/password`,
      () => new HttpResponse(null, { status: 204 }),
    ),
  );
  const refreshUser = () => Promise.resolve();
  const router = createMemoryRouter(
    [
      {
        path: "/trocar-senha",
        element: (
          <ChangePasswordPage
            apiClient={createApiClient({ baseUrl: API_URL })}
            refreshUser={refreshUser}
          />
        ),
      },
      { path: "/", element: <p>Home</p> },
    ],
    { initialEntries: ["/trocar-senha"] },
  );
  render(
    <SessionUserContext
      value={{
        id: "00000000-0000-4000-8000-000000000001",
        name: "Fictitious Person",
        email: "person@example.com",
        role: "SELLER",
        mustChangePassword,
      }}
    >
      <RouterProvider router={router} />
    </SessionUserContext>,
  );
  return router;
}

async function change() {
  const user = userEvent.setup();
  await user.type(screen.getByLabelText("Senha atual"), "Temporaria-2026");
  await user.type(screen.getByLabelText("Nova senha"), "Nova-Senha-2026");
  await user.type(
    screen.getByLabelText("Repita a nova senha"),
    "Nova-Senha-2026",
  );
  await user.click(screen.getByRole("button", { name: "Trocar senha" }));
}

describe("ChangePasswordPage", () => {
  it("explains to a person with a pending change that the temporary password must be replaced", () => {
    setUp(true);

    expect(
      screen.getByRole("heading", { level: 1, name: "Trocar senha" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/senha temporária/i, { exact: false }),
    ).toBeInTheDocument();
  });

  it("takes a person with a pending change to the home after the change", async () => {
    const router = setUp(true);

    await change();

    await waitFor(() => expect(router.state.location.pathname).toBe("/"));
  });

  it("keeps a person with no pending change on the page after the change", async () => {
    const router = setUp(false);

    await change();

    expect(await screen.findByText("Senha alterada.")).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/trocar-senha");
  });
});
