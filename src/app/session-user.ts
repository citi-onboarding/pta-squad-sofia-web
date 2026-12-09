import { createContext, useContext } from "react";

import type { SessionUser } from "@/features/auth/types/session";

export const SessionUserContext = createContext<SessionUser | null>(null);

// Who is signed in. Only for pages inside RequireRole.
export function useSessionUser(): SessionUser {
  const user = useContext(SessionUserContext);
  if (!user) throw new Error("This page is outside the route protection.");
  return user;
}
