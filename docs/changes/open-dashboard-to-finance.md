---
change_id: open-dashboard-to-finance
date: 2026-12-11
status: in-progress
owners: []
tags: [dashboard, access, finance, S3-17]
related_adrs: []
openspec_change: openspec/changes/open-dashboard-to-finance/
---

# Dashboard and overdue customers open to finance (S3-17)

## Objective

Let finance open `/painel` and `/painel/atraso`, with the same screens and
numbers as the sales manager, read-only (PRD 4.2 and 10.1).

## Change made

- `src/app/route-access.ts`: `/painel` and `/painel/atraso` take
  `DASHBOARD = ["SALES_MANAGER", "FINANCE"]`. `tab: false` stays, so on the phone
  both items are in the account menu for finance too, and the finance tab bar
  stays "Clientes" and "Aprovações".
- `router.tsx`, the dashboard screens, and the API calls are unchanged: the
  router builds the routes from the map.

**The S3-04 spec is modified.** The requirement "Sales manager only" of the
`dashboard` capability (`add-weekly-dashboard`), with its scenario "Other
roles" (a seller or finance user sees the no-access screen), becomes "Sales
manager and finance open the dashboard". S3-04 cited RN-08, but RN-08 bounds a
seller to their own portfolio and does not forbid finance; PRD 4.2 lets finance
see every customer and order, and PRD 10.1 gives the commercial dashboard to the
manager and finance.

## Resulting behavior

- Finance opens `/painel` and `/painel/atraso` with the data the API returns,
  and finds "Painel" and "Clientes em atraso" in its sidebar and, on the phone,
  in the account menu.
- The sales manager keeps both screens and menu items.
- Seller and administrator see "Você não tem acesso a esta página", make no
  dashboard call, and have neither item in their menu.
- The overdue customers screen also opens the overdue titles of one customer;
  finance already sees every customer (PRD 4.2).

## Impact

- API: needs the S3-17 API change (`open-dashboard-to-finance`) merged first or
  together; without it, finance sees the screens' load error, because the API
  still answers `403`.
- No `VITE_*` change, no new screen, no new action.
- Rollback: revert.

## Validations executed

Run on 2026-12-11 in `C:\dev\wt-s3-17-web`, sequentially, with
Playwright on its own servers (`CI=1`, ports 4173 and 4174 free).

| Gate      | Command                                                          | Result                                                                                                                        |
| --------- | ---------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Red       | `vitest run` on `route-access`, `app-layout`, and `router` tests | 13 failed, all finance cases; manager, seller, and admin passed                                                               |
| Red (e2e) | `playwright test e2e/dashboard.spec.ts`                          | finance test failed ("Você não tem acesso a esta página"); 5 passed                                                           |
| Format    | `pnpm format:check`                                              | passed                                                                                                                        |
| Verify    | `pnpm verify` (typecheck, lint, tests, spec, skills)             | 2954/2954; spec 21/21                                                                                                         |
| Coverage  | `pnpm test:coverage`                                             | 2954/2954, statements 96.59%, branches 91.65%, functions 96.76%, lines 97.43% (a first run had 4 timeouts in untouched tests) |
| Build     | `pnpm build`                                                     | passed                                                                                                                        |
| E2E       | `CI=1 pnpm test:e2e` (Playwright + axe)                          | 349 passed, 6 skipped, 1 failed: `login.spec.ts` still listed the old finance menu; updated, `login.spec.ts` 29/29            |

## Related artifacts

- Proposal: `openspec/changes/open-dashboard-to-finance/proposal.md`
- Specs: `openspec/changes/open-dashboard-to-finance/specs/dashboard/spec.md`
- Design: `openspec/changes/open-dashboard-to-finance/design.md`
- Tasks: `openspec/changes/open-dashboard-to-finance/tasks.md`
- Modified: `openspec/changes/add-weekly-dashboard/specs/dashboard/spec.md`
  ("Sales manager only")
- ADR: Not applicable (local, reversible change).

## Usage

Sign in as finance and open "Painel" or "Clientes em atraso" from the menu.

## Implementation notes

- `add-weekly-dashboard` is not archived yet, so `openspec/specs/dashboard/`
  does not exist. Archive `add-weekly-dashboard` before this change so the
  RENAMED and MODIFIED deltas apply to the right requirement.
