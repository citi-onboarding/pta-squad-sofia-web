## Why

Finance sees every customer and every order (PRD 4.2), and PRD 10.1 gives the
commercial dashboard to the sales manager and to finance. S3-04 opened
`/painel` and `/painel/atraso` to `SALES_MANAGER` only, citing RN-08, but RN-08
restricts a seller to their own portfolio and says nothing against finance.
S3-17 lets finance read both screens before the 2026-12-12 presentation.

## What Changes

- `/painel` and `/painel/atraso` open to `FINANCE`, with the same screens and
  numbers as the sales manager's, read-only.
- Both items enter the finance menu: in the sidebar, and on the phone in the
  account menu, as for the manager.
- `SELLER` and `ADMIN` keep seeing "Você não tem acesso a esta página".
- This modifies the S3-04 requirement "Sales manager only" (scenario "Other
  roles") of the `dashboard` capability.
- Out of scope: a finance home screen, the mobile app, exporting the dashboard,
  and any new action.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `dashboard`: the weekly dashboard and the overdue customers open to the sales
  manager and finance.

## Impact

- **Business.** PRD 4.2 and 10.1.
- **Security.** The API checks every call again (API change
  `open-dashboard-to-finance`); the web only offers the screens. No `VITE_*`
  change.
- **API contract.** None: the same routes and schemas. The screens need the API
  change merged to show data to finance.
- **Documentation.** `docs/changes/open-dashboard-to-finance.md`.
