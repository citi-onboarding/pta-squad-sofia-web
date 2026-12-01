import { fireEvent, render, screen } from "@testing-library/react";
import { Link } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";

import { useToast } from "@/shared/ui/use-toast";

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

vi.mock("./routes/home-page", () => ({
  HomePage: () => <ScreenWithMessage />,
}));

describe("AppProviders", () => {
  it("shows the message of a screen and keeps it when the person changes screens", async () => {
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
