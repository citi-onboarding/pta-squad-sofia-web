import { fireEvent, render, screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { Link } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";

import { server } from "@/shared/testing/msw/server";
import { useToast } from "@/shared/ui/use-toast";

import { session } from "./api-client";
import { AppProviders } from "./providers";

function ScreenWithMessage() {
  const { showFailure } = useToast();

  return (
    <>
      <button onClick={() => showFailure("O ERP não respondeu")}>fail</button>
      <Link to="/another-page">leave</Link>
    </>
  );
}

vi.mock("./routes/role-home-page", () => ({
  RoleHomePage: () => <ScreenWithMessage />,
}));

describe("AppProviders", () => {
  it("shows the message of a screen and keeps it when the person changes screens", async () => {
    server.use(
      http.post("*/api/v1/auth/login", () =>
        HttpResponse.json({
          accessToken: "access-token",
          accessTokenExpiresAt: "2999-12-01T12:15:00.000Z",
          refreshToken: "refresh-token",
          refreshTokenExpiresAt: "2999-12-08T12:00:00.000Z",
          user: {
            id: "00000000-0000-4000-8000-000000000001",
            name: "Fictitious Person",
            email: "person@example.com",
            role: "SELLER",
          },
        }),
      ),
    );
    await session.signIn({ email: "person@example.com", password: "x" });
    render(<AppProviders />);

    fireEvent.click(screen.getByRole("button", { name: "fail" }));
    expect(screen.getByRole("alert")).toHaveTextContent("O ERP não respondeu");

    fireEvent.click(screen.getByRole("link", { name: "leave" }));
    expect(
      await screen.findByRole("heading", { name: "Page not found" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("O ERP não respondeu");
  });
});
