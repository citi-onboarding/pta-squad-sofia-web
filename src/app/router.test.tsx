import { QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { describe, expect, it } from "vitest";

import { createQueryClient } from "@/shared/lib/query/create-query-client";
import { ToastProvider } from "@/shared/ui/toast";

import { routes } from "./router";

function renderRoute(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });

  render(
    <QueryClientProvider client={createQueryClient()}>
      <ToastProvider>
        <RouterProvider router={router} />
      </ToastProvider>
    </QueryClientProvider>,
  );
}

describe("application router", () => {
  it("renders the home page inside the application layout", async () => {
    renderRoute("/");

    expect(
      within(screen.getByRole("banner")).getByText("DistriLux"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Portal de pedidos" }),
    ).toBeInTheDocument();
    expect(await screen.findByText("API online")).toBeInTheDocument();
  });

  it("offers the showcase in development, outside the application layout", async () => {
    renderRoute("/design-system");

    expect(
      await screen.findByRole("heading", { name: "Design system" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Cores" })).toBeInTheDocument();
    expect(screen.queryByRole("banner")).not.toBeInTheDocument();
  });

  it("renders the not-found page inside the application layout", () => {
    renderRoute("/missing-route");

    expect(
      within(screen.getByRole("banner")).getByText("DistriLux"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Page not found" }),
    ).toBeInTheDocument();
  });
});
