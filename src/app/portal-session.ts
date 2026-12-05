import type { QueryClient } from "@tanstack/react-query";

import type { Digest } from "@/features/auth/session/login-attempts";
import { createSession } from "@/features/auth/session/session";
import { createBrowserApiClient } from "@/shared/lib/api/client";

import { createSearchMemory } from "./search-memory";

type PortalSessionOptions = {
  baseUrl?: string;
  queryClient: QueryClient;
  storage: Storage | undefined;
  now: () => Date;
  digest: Digest | undefined;
};

// The session and the one API client every screen receives. The session itself
// talks to the API through a client without the hooks.
export function createPortalSession({
  baseUrl,
  queryClient,
  ...sessionOptions
}: PortalSessionOptions) {
  const searchMemory = createSearchMemory();
  const session = createSession({
    ...sessionOptions,
    client: createBrowserApiClient({ baseUrl }),
    clearData: () => {
      void queryClient.cancelQueries();
      queryClient.clear();
      searchMemory.clear();
    },
  });

  const apiClient = createBrowserApiClient({
    baseUrl,
    getAuthHeaders: session.getAuthHeaders,
    onUnauthorized: session.handleUnauthorized,
  });

  return { session, apiClient, searchMemory };
}
