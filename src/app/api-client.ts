import { browserDigest, browserStorage } from "./browser-capabilities";
import { createPortalSession } from "./portal-session";
import { queryClient } from "./query-client";

export const { apiClient, session, searchMemory } = createPortalSession({
  queryClient,
  storage: browserStorage(),
  now: () => new Date(),
  digest: browserDigest(),
});
