import { QueryClient } from "@tanstack/react-query";

export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 60_000,
        retry: 1,
        refetchOnWindowFocus: false,
        // It would happen without anyone there and keep the session alive.
        refetchOnReconnect: false,
      },
    },
  });
}
