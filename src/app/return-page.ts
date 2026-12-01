import { matchPath } from "react-router-dom";
import { z } from "zod";

import { HOME_PATH, SIGN_IN_PATH } from "./route-access";

const PORTAL = "http://portal.invalid";

const signInStateSchema = z.object({
  from: z.string().optional().catch(undefined),
  reason: z.literal("expired").optional().catch(undefined),
});

// What RequireRole left for the sign-in page in the navigation state.
export function readSignInState(state: unknown) {
  return signInStateSchema.safeParse(state).data ?? {};
}

// Only pages of this portal: "//example.com" would lead to another site.
export function returnPage(from: string | undefined): string {
  if (!from?.startsWith("/")) return HOME_PATH;

  const { origin, pathname, search, hash } = new URL(from, PORTAL);
  const isPortalPage = origin === PORTAL && !pathname.startsWith("//");
  return isPortalPage && !matchPath(SIGN_IN_PATH, pathname)
    ? `${pathname}${search}${hash}`
    : HOME_PATH;
}
