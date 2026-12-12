---
change_id: add-customer-refresh
date: 2026-12-11
status: in-progress
owners: [giovannareis7]
tags: [web, customers, erp, us-003, sprint-3]
related_adrs: []
openspec_change: openspec/changes/add-customer-refresh/
---

# "Atualizar agora" in the customer profile (S3-13, US-003)

## Objective

The profile can be up to one hour behind the ERP. The "Atualizar agora" button
asks the API to read the customer from the ERP now, so a payment made minutes
ago shows in the available credit.

## Change made

- `api/refresh-customer.ts` calls `POST /api/v1/customers/:code/refresh` and
  validates the answer with the profile schema.
- `RefreshCustomer` runs the call as a mutation. On success the answer replaces
  the profile query data (`["customers", code]`), so there is no second GET. On
  failure the query data is untouched, so the screen keeps what it showed.
- The "Atualizado em" badge next to the credit is unchanged: it still shows the
  last synchronization of the whole ERP copy (decided in the S3-13 review,
  2026-12-11). The button sits next to it, and the refresh time shows in the
  message "Cliente atualizado em DD/MM/AAAA, HH:MM".
- The profile schema accepts the new optional `refreshedAt` and `dataAsOf`
  (absent from an older API).
- The `429` and `503` `detail` are written by the API for the person and shown
  as they come; anything else shows a fixed sentence.

## Resulting behavior

- The button reads "Atualizando…" and is disabled while the call runs.
- Success: the new profile and "Cliente atualizado em 11/12/2026, 14:25".
- `429`: "Este cliente foi atualizado há menos de 1 minuto."; previous data kept.
- `503`: "O ERP não respondeu. Os dados abaixo são de …"; previous data kept.
- Other failures: "Não foi possível atualizar agora. Tente de novo."
- The button is enabled again after any answer.

## Impact

- Needs the API change `add-customer-refresh` (new route and optional fields).
- Security: the browser only calls the API with the session. The ERP key, the
  portfolio check, and the one-minute limit stay in the API.

## Validations executed

Run on 2026-12-11, branch `feat/s3-13-customer-refresh`, API simulated with MSW
and Playwright routes.

- Red: `vitest run src/features/customers/__tests__/customer-refresh.test.tsx`
  — 7 of 7 failed before the code existed; the e2e test failed waiting for
  "Atualizar agora".
- `pnpm format:check` — passed.
- `pnpm verify` (typecheck, lint, `pnpm test` 2954/2954,
  `openspec validate --all --strict` 21/21, `skills:check`) — passed.
- `pnpm test:coverage` — 2954/2954; lines 97.45%, branches 91.63%.
- `pnpm build` — passed.
- `pnpm test:e2e` — 349 passed, 6 skipped, including "refreshes the customer
  now, with the new time, accessible" (axe) and the 390 px checks of the profile.
- Runs in parallel with the API gates had 5 s timeouts in `router.test.tsx`,
  `contract-review-page.test.tsx`, and `order-editor.test.tsx`, which this
  change does not touch; `router.test.tsx` passed alone twice and the final
  sequential runs above passed.

## Related artifacts

- Proposal: `openspec/changes/add-customer-refresh/proposal.md`
- Spec: `openspec/changes/add-customer-refresh/specs/customers/spec.md`
- Design: `openspec/changes/add-customer-refresh/design.md`
- Tasks: `openspec/changes/add-customer-refresh/tasks.md`
- ADR: Not applicable (local, reversible change).

## Usage

Open a customer profile and activate "Atualizar agora" next to the
"Atualizado em" badge.

## Implementation notes

- The API allows one refresh per customer per minute for all users together,
  so a person may get the `429` for a refresh someone else made.
