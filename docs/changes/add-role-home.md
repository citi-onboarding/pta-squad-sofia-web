---
change_id: add-role-home
date: 2026-12-11
status: in-progress
owners: [Luiz Fernando]
tags: [app-shell, customer-risk, home, seller]
related_adrs: []
openspec_change: openspec/changes/add-role-home/
---

# Home of each role and the seller's customers in high risk (S3-12)

## Objective

Replace the provisional home ("Portal de pedidos" and "API online") with the
screen each role works from: the seller sees the customers of their own
portfolio in high risk and why (US-028), the sales manager keeps the orders
blocked by credit (S2-10), finance opens on its approvals, and the administrator
keeps the "Início" of S3-09 (US-001, RN-08).

## Change made

- OpenSpec `add-role-home` with deltas for `app-shell` (the home of each role),
  `customer-risk` (the seller's high-risk section), and `api-connectivity` (the
  API status leaves the home). The design fixes the texts shared by the three
  sessions that build S3-12 in parallel.
- New e2e `e2e/role-home.spec.ts` against the simulated API; the e2e that
  expected "Portal de pedidos" or "API online" (`login`, `blocked-orders`,
  `real-api`) now expect "Início", the role's own content, or the finance
  redirect. `e2e/support/simulated-risk.ts` can now answer a run not calculated,
  a failure, and counts the list requests.
- The section and the page per role are built in the `customer-risk` feature
  and in `src/app` by the sibling sessions of S3-12; this document is updated
  with their validations after the merge.

## Resulting behavior

- Seller: "Início" with the profile and "Clientes em risco": only `HIGH`, at
  most 5, in the API's priority order, each with the "Risco alto" badge, its
  main reason, the last purchase, the 12-month revenue, and since when it is in
  high risk; each customer is one link to its profile; a customer without
  contact for more than 5 business days says "Risco alto sem contato há mais de
  5 dias úteis" and has a red stripe on the side; "Ver todos" opens
  `/clientes-em-risco`.
- Seller, other states: "O risco ainda não foi calculado.", "Nenhum cliente da
  sua carteira em risco alto.", and an error with "Tentar de novo".
- Sales manager: "Início" with "Pedidos bloqueados por crédito"; no customers at
  risk on the home.
- Finance: `/` (also from the logo) goes to `/aprovacoes`.
- Administrator: the "Início" of S3-09, unchanged.
- No home shows "Portal de pedidos" or the API status.

## Impact

- Web only. `GET /api/v1/risk/customers` (S3-07) is reused unchanged; no API
  change or migration.
- The seller downloads the whole risk list to show 5 (the same cache serves
  `/clientes-em-risco`); acceptable at current portfolio sizes.
- The `api-connectivity` requirement "API status on the home page" is removed;
  the health endpoint stays for monitoring.
- Tests or manuals that looked for "Portal de pedidos" or "API online" must
  change; the e2e of this repository were updated here.

## Validations executed

On branch `feat/s3-12-spec-e2e` (only `openspec/`, `e2e/`, `docs/`), before the
merge with the code of the two sibling sessions:

- `pnpm spec:validate`: 21 passed, 0 failed (`add-role-home` valid).
- `pnpm typecheck`: passed. `pnpm exec eslint e2e`: passed.
- `pnpm exec playwright test e2e/role-home.spec.ts`: Red as expected, 8 failed
  and 1 passed; the scenario added later (context of each customer and the link
  to the profile) also fails for the missing section (the administrator's home already exists). Each failure is the
  missing new home: no "Início" heading for the seller and the manager, no
  "Clientes em risco" section, no "Ver todos", and finance stays on `/`.
- `pnpm exec playwright test e2e/login.spec.ts e2e/blocked-orders.spec.ts`: the
  tests that now expect "Início", the finance redirect, or the risk request fail
  for the same reason; the others pass. `e2e/customer-risk.spec.ts` passes with
  the extended simulator. `e2e/real-api.spec.ts` is skipped without the real
  API.
- Pending, in the integration session after the merge: `pnpm format:check`,
  `pnpm verify`, `pnpm test:coverage`, `pnpm build`, and `pnpm test:e2e` all
  green.

## Related artifacts

- Proposal: `openspec/changes/add-role-home/proposal.md`
- Design: `openspec/changes/add-role-home/design.md`
- Specifications: `openspec/changes/add-role-home/specs/app-shell/spec.md`,
  `openspec/changes/add-role-home/specs/customer-risk/spec.md`,
  `openspec/changes/add-role-home/specs/api-connectivity/spec.md`
- Tasks: `openspec/changes/add-role-home/tasks.md`
- ADR: Not applicable. The change composes existing features in the home route
  and reuses an existing endpoint; it is local to the web and reversible by a
  redeploy, with no new pattern, dependency, or cross-cutting trade-off.

## Usage

Sign in at `/` with each role. With the simulated API:
`pnpm exec playwright test e2e/role-home.spec.ts`.

## Implementation notes

- The e2e find the seller's section as a region named "Clientes em risco" and
  each customer as a list item; the manager's card as a region named "Pedidos
  bloqueados por crédito".
- The order shown is the API's (`HIGH` first, needing contact first, then the
  longest in `HIGH`); the browser does not re-sort.
