## Why

The portal API can already authenticate people, but the portal has no way in and
anyone can open any page. US-001 asks for each person to sign in and see only
what their role allows.

## What Changes

- Sign in, stay signed in while the portal is used, and sign out.
- Keep the access token in memory and the refresh token in the tab's session
  storage, and renew only when a call needs it, once at a time.
- Protect every route by role, from a single route map that the other screens
  register in and that the menu reads.
- Tell people what happened: wrong credentials, too many attempts, expired
  session, no access, and unavailable service.
- Replace the application layout with the role-aware portal layout.

In scope: the session, the route map and its protection, the sign-in, no-access,
home, and reserved pages, the layout, the README on registering a route, and an
end-to-end job in CI with a simulated API.

Out of scope: creating accounts, changing or recovering passwords, the opening
animation (S2-X1), the screens of each area, the contents of Dashboard and
Contracts, the mobile app, and periodic reading of the "Atualizado em" time.

Pages, layout, and menu are built on the S2-01 components (pull request #8).
Waiting for a decision, not implemented until then: where sign-out and the
"Atualizado em" badge go on small screens.

## Capabilities

### New Capabilities

- `auth`: sign-in, session, sign-out, and access to routes by role.
- `app-shell`: sign-in before the application layout.

### Modified Capabilities

None. `app-shell` comes from `api-connectivity`, not archived yet, so this change
adds a requirement to it instead of modifying one and does not depend on that
archive.

## Impact

- **Business:** each role sees only its own pages; nobody reaches a page without
  signing in.
- **Security:** no token in `localStorage`, cookies, URLs, or error reports. The
  API still checks every call; the portal is never the only barrier.
- **API contract:** uses the existing sign-in, renewal, current-user, and logout
  routes. Nothing changes in the API, whose idle limit (8 hours) ends sessions.
- **Other features:** they register routes in the map and receive the
  session-aware API client and the signed-in user from the app layer.
- **Documentation:** ADR-0008, README, and the change summary.
