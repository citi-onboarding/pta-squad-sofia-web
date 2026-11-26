## Context

See proposal.md - Why. The repository comes from the CITi boilerplate:
it already has a typed API client (`src/shared/lib/api/create-client.ts`)
with timeout, typed errors, and Zod validation, and a browser factory
(`src/shared/lib/api/client.ts`) that reads `VITE_API_URL`. The router
(`src/app/router.tsx`) has a home route and a catch-all not-found route,
but no shared layout. The example feature is still present and is
removed by `pnpm remove:example`.

The portal API exposes `GET /health/live`, which answers
`{"status":"ok"}` when the API process is up, and `GET /health/ready`,
which also checks the database.

## Goals / Non-Goals

**Goals:**

- Reuse the existing API client and environment handling; add no new
  HTTP layer.
- Keep the new feature isolated under `src/features/api-connectivity/`,
  following the `app → features → shared` dependency rule.
- Make every scenario in the specs testable without a running API.

**Non-Goals:**

- Periodic or live monitoring of the API status.
- Reporting database health or other API internals to users.
- Visual design beyond a minimal, readable layout.

## Decisions

### Use `GET /health/live` for the status check

The web app only needs to know whether it can reach the API.
`/health/live` answers exactly that and is validated with a Zod schema
that accepts only `{"status":"ok"}`.

- Rejected: `/health/ready`. It also reports database health, which is
  an API concern, and would show "API fora do ar" while the API itself
  is reachable.
- Rejected: the static `/health.json`. It only proves that the web app
  was served, not that the API is reachable.

### Split the feature into request, query, and view

- `api/`: a function that receives an `ApiClient` and requests
  `/health/live` with the schema.
- `queries/`: the TanStack Query definition that runs that request.- `components/`: a component that renders the online, offline, or
  checking message.

The client is created in the app layer with `createBrowserApiClient()`
and passed in, so the feature never builds its own client and tests can
inject a client that points to MSW.

- Rejected: calling `fetch` directly in the component. It would bypass
  timeout, typed errors, and Zod validation, and break the
  single-responsibility rule.

### Disable retries for the health query

The project's query client retries failed queries once by default
(`retry: 1` in `createQueryClient`), which would delay the offline
message. The health query sets `retry: false`, so the first failure
shows "API fora do ar".

- Rejected: keeping the default retries. More resilient to a single
  network blip, but the status would look stuck to the user.

### Check once when the page opens

The status is fetched when the home page mounts and is not polled.

- Rejected: polling with `refetchInterval`. Not required by the specs
  and adds background traffic.

### Wrap routes in an application layout

A layout route in `src/app/routes/` renders the shared frame and an
`<Outlet />`. The home page is its index child and the catch-all
not-found page is also a child, so both render inside the layout. The
route error page stays on the layout route.

- Rejected: repeating the frame inside each page. Easy to forget on new
  pages and duplicates markup.

### User-facing text in Portuguese

The messages "API online", "API fora do ar", and "Verificando API..."
are shown in Portuguese because the portal's users are Brazilian. Code,
tests, and identifiers stay in English.

### Resolve `fetch` when each request is sent

The shared API client used to capture `globalThis.fetch` when it was
created. The app-level client is created when its module loads, before MSW
patches `fetch` in the test setup, so app-level tests reached the real
network: they passed only when a local API was running and failed in CI. The
client now calls `globalThis.fetch` at request time.

- Rejected: creating the client lazily inside the home page. It fixes this
  page only; every future app-level client would hit the same problem.
- Rejected: longer test timeouts. They hid the real network call instead of
  removing it.

### No ADR

The change is local to the web repository and easy to revert, so it
does not meet the criteria for an ADR.

## Risks / Trade-offs

- [The API may not allow requests from the web origin (CORS), so the
  page would show "API fora do ar" while the API is up] → Verify
  manually against the local API with `pnpm dev`; if blocked, report it
  to the API owner, since changing the API is out of scope.
- [A hung API takes up to the client's default timeout (10 seconds)
  before the offline message appears] → Accepted for now; a refused
  connection fails immediately, which is the common local case.
- [`pnpm remove:example` may leave imports or tests that depend on the
  example] → Run typecheck and the full test suite right after removal
  and fix what breaks before adding new code.
- [`/health/live` reports "online" even when the database is down] →
  Accepted: database health is out of the web app's scope.

## Migration Plan

No data or deployment migration. Rollback is reverting the pull request.
