## Context

The API client (C0) calls `getAuthHeaders` before every request and
`onUnauthorized` after every `401`, the sign-in's included. Its errors carry the
response body, and the error reporter prints them. Every renewal replaces both
tokens, so a call sent with the previous access token can arrive after the
change and be refused. The API refuses renewals after 8 idle hours.

Features cannot import each other or the app layer. The S2-01 components and
`DESIGN.md` are not on `develop`.

## Goals / Non-Goals

**Goals:** a session no timer keeps alive; tokens out of storage, URLs, and
reports; one place that says who opens what.

**Non-Goals:** changing the API, coordinating tabs, and the screens of other
tasks.

## Decisions

### Session object, composed by the app

`features/auth/session/` creates the session from injected parts: an API client
without hooks, storage, clock, and what to do when it ends. `src/app` creates the
single instance, its hook-free client, and the hooked `apiClient` every screen
receives. The access token and the user live in the instance; `distrilux.session`
holds only the refresh token and its expiry, validated with Zod when read.

- Rejected: a feature that creates its own client. It breaks injection.
- Rejected: `localStorage` or a cookie created by the portal. They outlive the
  tab or travel by themselves.

### One renewal, on demand

`getAuthHeaders` waits for the shared renewal when less than 30 seconds are left.
The renewal does not depend on the caller's cancellation. A `401` ends the
session; any other failure reaches the caller and keeps it.

### A 401 is confirmed before ending the session

`onUnauthorized` asks `/me` with the current token through the hook-free client,
renewing first when needed, and one check serves every refused call. When `/me`
answers `401`, it tries one renewal. Only a `401` from a renewal ends the
session, which also covers a computer clock behind the server's.

- Rejected: ending on any `401`. A late answer to the previous token, or to the
  previous person's call, would sign out a valid session.

A renewal that answers another role erases the cached queries first: what was
read with the previous role may be outside what the new one can see (RN-08).

Each session has its own identity: a renewal or check that finishes after its
session ended changes nothing.

### Feature folders without the generator

The task asks for `pnpm gen:feature auth`. The feature keeps the folders the
generator creates (`api/`, `types/`, `components/`, `__tests__/`, and `queries/`
if one is needed), plus `session/`, but its files are written by hand. The
generator refuses an existing folder, so it would have to run before the Red
tests, and everything it writes is an example to delete.

### Sign-in without a mutation cache

The form calls the session directly. A TanStack Query mutation would keep the
password and the tokens in its cache, visible in the development tools.

### Errors without bodies

Sign-in and renewal replace a contract error with one that has no body, no
issues, and no cause.

### Sign-out and the query cache

The query client is created in `src/app`, outside the providers, so ending a
session can cancel and clear it. Sign-out waits for a renewal in progress, calls
the API, and clears everything even when the call fails.

### No reading when the connection comes back

`create-query-client.ts` sets `refetchOnReconnect: false`. TanStack Query reads
old data again by default when the connection comes back, which happens without
anyone there and would renew the session. The file is shared by every feature: a
query that needs it can still ask for it, but it would keep the session alive.

### Built on S2-01

The pages are built on the S2-01 components (pull request #8, branch
`feat/s2-01-design-system`), and this branch is based on that one.

The design system's test reads `DESIGN.md`, which only exists in pull request #7.
Until #7 is merged, `tokens.test.ts` is the only accepted failure. Each cycle
checks that it is the only one, and everything runs again after #7.

### Sign-in page

The fields are uncontrolled, so the password is in no React state, and the form
declares `POST`, so a submission before the portal loads puts nothing in the URL.
The kept page comes from the navigation state, checked with Zod: only a path of
this portal is followed, because an address such as `//example.com` would lead to
another site.

A timer removes the too-many-attempts message when its 15 minutes end. It only
changes the text: it calls nothing and does not touch the session.

The sign-in page follows the prototype: a box with an icon, a title, and a
sentence for each message, a "Mostrar" button inside the password field, and the
still drawing of the opening composition (`DESIGN.md`) in the navy block, whose
animation belongs to S2-X1. Two shared components gained an option for it: an
icon for `Alert` and an action inside `TextField`.

### Counting attempts

`distrilux.login-attempts`, in session storage, only chooses a message; the API
is what locks. Only a `401` counts. The button stays active, a refusal keeps the
message, and another email restarts the count. SHA-256 only exists in secure
contexts; without it nothing is counted or stored.

### Blocked session storage

Session storage can be missing or throw, because of privacy settings. The
session then lives only in memory and refusals are not counted, instead of
keeping the person out.

### Route map

`src/app/route-access.ts` has, for each route, its path, its roles, its menu
label when it has one, and whether its screen is ready. `RequireRole` and the
menu read it. The role is checked before the missing screen, so a page that does
not exist yet already denies.

Until the pages exist, the map and `RequireRole` are built and tested without
being connected to `router.tsx`: connecting them earlier would lock everyone out
of a portal without a sign-in page. Cycle 5 connects them together with the
sign-in page: the application layout is inside a first protection, and each route
has its own. `ApiStatus` stays on the home.

### End-to-end tests in CI

CI runs the end-to-end tests in this pull request, with the API simulated in the
browser, so they need no backend or secret. The job is added with the tests,
after the pages. The real integration is checked locally.

- Every simulated answer is parsed, strictly, with the Zod schemas the portal
  uses for the real one, so an invented or missing field fails the test. Error
  answers follow the API's Problem Details.
- Before the pull request, the same tests also run against the real API,
  locally, with Docker, and the result is recorded. The preview origin is
  allowed by an environment variable of that run, not by editing `.env`. The
  real API accepts 10 sign-ins per minute per address, so the tests are grouped
  within that limit.
- The job is proved able to fail: a visible text is broken on purpose, the
  failure is recorded, and the text is restored.
- Tests wait for what appears on the page, never for a fixed time.
- When the job fails, it keeps the Playwright report and the screenshots as
  artifacts. The simulated data is fictitious, so they hold no real data.

### Layout

`RequireRole` gives the signed-in person to the pages through a context, and
starts them again when the role changes: an open page keeps showing what it read
even after the cache is erased. The sidebar, the top strip, and the tab bar are
all in the document, and CSS shows the ones of the width, at 760px. The layout
reads the badge once for both places. Below 760px the badge is in a line under
the top strip, as in the prototype: the logo leaves no room for it in one line. "Novo pedido" is in the middle of the tab
bar, as in `DESIGN.md`, or it would not be reachable below 760px. The logo is
text: the repository has no image of it yet.

Where the prototype contradicts the task, the task wins. These stay out: the
attempts left, "Conta bloqueada", the unlock time, and the disabled button. "Show
password", "Esqueci minha senha", and changing the password are not in the task.
The image of the logo comes later. Both notes go in the pull request.

## Risks / Trade-offs

- [A duplicated or reopened tab copies session storage] → Accepted; the copies
  share a refresh token and can sign each other out.
- [A reload or a timeout during a renewal loses the new tokens] → Accepted; the
  person signs in again.
- [A clock far behind the server's keeps an expired token in use] → The calls in
  progress fail, and the check after the `401` renews the session.
- [Idle time is measured on sign-in and renewal] → The session can end up to
  about 15 minutes before 8 hours without calls.
- [A screen that polls keeps the session alive] → No screen polls. The "Atualizado
  em" badge (S2-01) reads its time when a screen opens and when the window gets
  the focus back. Coming back to the window is a person using the portal, so it
  is real use and does not break the 8 hours.
- [The fifth refusal may not be the API's] → Accepted; the message never reveals
  accounts.
- [A hash of an email can be guessed by trying emails] → It stays in the tab and
  is erased on success; nothing else is kept.
- [`api-connectivity` is not archived] → The `app-shell` delta only adds a
  requirement, so neither archive depends on the other.

## Open Questions

None.
