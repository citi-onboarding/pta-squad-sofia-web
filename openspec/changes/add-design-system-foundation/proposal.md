## Why

Every Sprint 2 screen needs the same buttons, fields, tables, order statuses,
and "Atualizado em" badge, but the web only has the boilerplate look (Arial,
white background, automatic dark mode). Building these pieces once, from
`DESIGN.md`, avoids one version per screen and reviews returned for visual
differences. Task S2-01 (TEC-04).

## What Changes

- Put the `DESIGN.md` tokens in the Tailwind theme and remove the automatic
  dark mode, including the `dark:` classes of the existing pages.
- Serve Manrope and Inter from the project, with no request to a font server.
- Add the 13 shared components: Button, TextField, DataTable, StatusBadge,
  Alert, EmptyState, LastSyncBadge, PageHeader, Section, Tag, ColorField,
  Toast, and Skeleton.
- Add the map of the 11 order statuses: Portuguese name and tone.
- Add the shared request for the time of the last synchronization, used by the
  badge on every screen.
- Add a showcase page at `/design-system`, in development only, checked by axe.

**In scope:** web only: `src/shared`, the toast provider, the development
route, and the end-to-end tests.

**Out of scope:** mobile app theme (Sprint 3); portal layout, menu, sign-in,
route protection, and the API client with the session (S2-02); components of a
single screen (S2-05, S2-06, S2-07, S2-09); the opening animation (S2-X1); the
API endpoint (S2-00).

## Capabilities

### New Capabilities

- `design-system`: the DistriLux visual identity, the shared interface pieces
  every screen uses, and the name and tone of each order status. No feature has
  this name, because the code is in `src/shared`.
- `sync-status`: how screens show when the ERP data was last synchronized.

### Modified Capabilities

None.

## Impact

- **Business:** unblocks the screens of S2-02, S2-05, S2-06, S2-07, S2-08, and
  S2-09. The sales rep sees how recent the ERP data is (US-002).
- **Security:** no login, permission, credit, or personal data. No new secret;
  fonts are served locally, so no request leaves for a third party. The
  synchronization request needs a session, which the injected API client
  provides.
- **API contract:** consumes `GET /api/v1/erp-sync/status` (S2-00), which
  answers `{ "lastSuccessfulSyncAt": "<ISO date and time>" | null }`. Until it
  reaches `develop`, tests simulate it. No API change is made here.
- **Code:** `src/shared/styles/globals.css`, new `src/shared/ui/` and
  `src/shared/lib/sync-status/`, `src/app/providers.tsx`, `src/app/router.tsx`,
  a development page in `src/app/routes/`, the existing pages that use `dark:`
  classes, `e2e/`, and `playwright.config.ts`.
- **Documentation:** `README.md`.
- **Dependencies:** `@fontsource-variable/manrope` and
  `@fontsource-variable/inter` (OFL-1.1), to serve the client's fonts locally.
- **Dependency:** `@base-ui/react` 1.9.0 (MIT), unstyled accessible behavior chosen
  by the PM; used here by the message and later by dialogs, drawers, menus,
  popovers, and comboboxes.
- **Depends on:** pull request #7 (`DESIGN.md` and ADR-0007) in `develop`.
