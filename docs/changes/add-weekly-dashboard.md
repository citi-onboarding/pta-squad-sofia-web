---
change_id: add-weekly-dashboard
date: 2026-12-09
status: in-progress
owners: [Luiz Fernando]
tags: [dashboard, sales-manager]
related_adrs: []
openspec_change: openspec/changes/add-weekly-dashboard/
---

# Weekly dashboard and overdue customers (web)

## Objective

The sales manager needs to see how the week is going (US-013) and which
customers are overdue (US-014). This change gives them `/painel` and
`/painel/atraso` on top of the API routes of the same task.

## Change made

- New feature `src/features/dashboard/` that imports only `src/shared`.
- `api/dashboard-api.ts` calls `GET /api/v1/dashboard/week`,
  `GET /api/v1/dashboard/overdue-customers`, and
  `GET /api/v1/dashboard/overdue-customers/{code}`, and checks every answer
  with Zod.
- `queries/dashboard-queries.ts` keys the week query by the chosen week and
  the overdue list by the chosen seller.
- `WeeklyDashboard` and `OverdueCustomers` render the two screens; the pages
  in `src/app/routes` mount them. `LoadError` is shared by both.
- `route-access.ts`: `/painel` and `/painel/atraso` open for `SALES_MANAGER`
  only and enter the sidebar menu. On the phone both go to the account menu
  (`tab: false`), since the manager's five tabs are full. The provisional
  `DashboardPlaceholderPage` is removed.

## Resulting behavior

- `/painel` shows the week's invoiced sales as the main number, the change
  against the previous week in reais and percent ("—" when the API sends
  `null`), the portal orders, sales by seller and by state, and the last sync
  time.
- "Semana anterior" and "Próxima semana" move by seven days; the screen asks
  the API for that week.
- `/painel/atraso` lists overdue customers in the API order with the overdue
  amount, the largest delay, and the seller; the seller filter asks the API
  again; choosing a customer shows its overdue titles.
- A seller or finance user who opens either address sees the no-access
  screen. Finance no longer opens `/painel`, which was a placeholder (RN-08).

## Impact

- Web only. It reads the routes of the API pull request of S3-04
  (`citi-onboarding/pta-squad-sofia-api#34`). Until that merges, both screens
  show their load error against the real API.
- Navigation: two new sidebar items for the sales manager, and two new items
  in the phone account menu. Tabs do not change.
- No environment change and no new dependency.

## Validations executed

Run on 2026-12-09, after the rebase on `develop` (`7b99bd2`):

- `pnpm verify` (typecheck, lint, test, spec:validate, skills:check): first
  `Tests 2 failed | 2232 passed (2234)` (two tests still expected the old
  `/painel` placeholder and the old account menu); after the fix,
  `Test Files 102 passed (102)`, `Tests 2234 passed (2234)`.
- `pnpm build`: exit code 0.
- `pnpm prettier --check . --end-of-line auto`: "All matched files use
  Prettier code style!". Without the flag it fails on this Windows checkout
  only because of CRLF line endings.
- `pnpm test:e2e`: `2 failed`, `6 skipped`, `262 passed`. One failure was the
  contracts menu check without the new items, now fixed; the other,
  "section: 2px navy rule and title", passed on the next run. Rerun of
  `e2e/contracts.spec.ts`, `e2e/design-system-components.spec.ts`, and
  `e2e/login.spec.ts`: `106 passed`.

Review fixes (web #23), 2026-12-09, after merging `develop` with web #21:

- `e2e/dashboard.spec.ts` opens `/painel` and `/painel/atraso` as the sales
  manager against the simulated API (`e2e/support/simulated-dashboard.ts`,
  checked with the portal's strict schemas): week, previous week with "—",
  seller filter, a customer's titles, and axe on each state; both screens at
  390 px with no horizontal scroll. `pnpm exec playwright test
e2e/dashboard.spec.ts`: `4 passed`.
- `e2e/real-api.spec.ts`: finance now expects "Você não tem acesso a esta
  página" on `/painel` (RN-08). Not run here: it needs the real API.
- Gates after the fixes: see the pull request.

## Related artifacts

- Proposal: `openspec/changes/add-weekly-dashboard/proposal.md`
- Specifications: `openspec/changes/add-weekly-dashboard/specs/dashboard/spec.md`
- Design: `openspec/changes/add-weekly-dashboard/design.md`
- Tasks: `openspec/changes/add-weekly-dashboard/tasks.md`
- ADRs: Not applicable. The feature follows the pattern already in the web (a
  component that receives the API client, React Query, Zod, MSW tests) and
  adds no dependency, boundary, or contract of its own.

## Usage

Not applicable. The screens are reached from the sales manager's menu.

## Implementation notes

Not applicable. The design document holds the decisions.
