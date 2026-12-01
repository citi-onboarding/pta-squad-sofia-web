import { onlineManager, QueryObserver } from "@tanstack/react-query";
import { afterEach, describe, expect, it, vi } from "vitest";

import { createQueryClient } from "./create-query-client";

describe("createQueryClient", () => {
  it("provides stable server-state defaults", () => {
    const options = createQueryClient().getDefaultOptions().queries;

    expect(options).toMatchObject({
      staleTime: 60_000,
      retry: 1,
      refetchOnWindowFocus: false,
    });
  });

  describe("when the connection comes back", () => {
    afterEach(() => {
      onlineManager.setOnline(true);
    });

    it("reads again only the queries that ask for it", async () => {
      const queryClient = createQueryClient();
      const common = vi.fn(() => "common");
      const asking = vi.fn(() => "asking");
      const unsubscribe = [
        new QueryObserver(queryClient, {
          queryKey: ["common"],
          queryFn: common,
          staleTime: 0,
        }),
        new QueryObserver(queryClient, {
          queryKey: ["asking"],
          queryFn: asking,
          staleTime: 0,
          refetchOnReconnect: true,
        }),
      ].map((observer) => observer.subscribe(() => undefined));
      queryClient.mount();
      await vi.waitFor(() => {
        expect(queryClient.isFetching()).toBe(0);
      });
      expect(common).toHaveBeenCalledTimes(1);

      onlineManager.setOnline(false);
      onlineManager.setOnline(true);

      // The second query proves that the return of the connection was handled.
      await vi.waitFor(() => {
        expect(asking).toHaveBeenCalledTimes(2);
      });
      expect(common).toHaveBeenCalledTimes(1);

      unsubscribe.forEach((stop) => {
        stop();
      });
      queryClient.unmount();
    });
  });
});
