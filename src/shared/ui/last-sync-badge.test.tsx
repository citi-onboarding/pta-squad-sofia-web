import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { LastSyncBadge } from "./last-sync-badge";

describe("LastSyncBadge", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("shows the time of the last synchronization in Recife time", () => {
    render(<LastSyncBadge lastSyncAt="2026-12-01T12:50:00Z" />);

    expect(
      screen.getByText("Atualizado em 01/12/2026, 09:50"),
    ).toBeInTheDocument();
  });

  it("shows midnight as 00:00", () => {
    render(<LastSyncBadge lastSyncAt="2026-12-02T03:00:00Z" />);

    expect(
      screen.getByText("Atualizado em 02/12/2026, 00:00"),
    ).toBeInTheDocument();
  });

  it("keeps Recife time when the browser is in another time zone", async () => {
    vi.stubEnv("TZ", "Asia/Tokyo");
    vi.resetModules();
    expect(new Date("2026-12-01T12:50:00Z").getHours()).toBe(21);
    const { LastSyncBadge: BadgeInTokyo } = await import("./last-sync-badge");

    render(<BadgeInTokyo lastSyncAt="2026-12-01T12:50:00Z" />);

    expect(
      screen.getByText("Atualizado em 01/12/2026, 09:50"),
    ).toBeInTheDocument();
  });

  it("says there is no information when the ERP was never synchronized", () => {
    render(<LastSyncBadge lastSyncAt={null} />);

    expect(
      screen.getByText("Atualizado em: sem informação"),
    ).toBeInTheDocument();
  });

  it.each(["ontem", "2026-12-01T12:50:00", "2026-02-30T12:50:00Z"])(
    "says there is no information for the invalid time %s and keeps the screen working",
    (lastSyncAt) => {
      render(
        <main>
          <h1>Ficha do cliente</h1>
          <LastSyncBadge lastSyncAt={lastSyncAt} />
        </main>,
      );

      expect(
        screen.getByText("Atualizado em: sem informação"),
      ).toBeInTheDocument();
      expect(screen.getByRole("heading")).toHaveTextContent("Ficha do cliente");
    },
  );
});
