---
change_id: add-customer-list
date: 2026-12-10
status: in-progress
owners: []
tags: [customers]
related_adrs: []
openspec_change: openspec/changes/add-customer-list/
---

# Customer list on /clientes (web)

## Objective

Open the customers screen already listing the portfolio, as the team's
prototype does, instead of an empty screen that waits for 2 typed characters.

## Change made

In `src/features/customers/`:

- `api/list-customers.ts` calls `GET /api/v1/customers` without `q` through the
  injected `ApiClient` and validates `{ items, total }` with `customerListSchema`.
- `customerListQueryOptions` (key `["customers", "list"]`, no silent retry).
- `components/customer-list.tsx`: subtitle by role, rows (initials, name,
  `code · city/UF`, situation only when not `ATIVO`, arrow), the
  "Mostrando X de N. Refine a busca." note, and the loading, error and empty
  states.

In `src/app/routes/customers-page.tsx`, the page follows the typed text and
shows the list only while the trimmed text has fewer than 2 characters. The
search (`CustomerSearch`) and its memory are unchanged; `/pedidos/novo` still
uses the search alone.

## Resulting behavior

- Opening `/clientes` lists up to 50 customers by name.
- Seller: "Sua carteira tem N clientes." Manager and finance: "Todos os
  clientes, de todas as carteiras (N)."
- Typing 2+ characters shows the search result and hides the list; clearing the
  text brings the list back. A remembered search opens as the result.
- Failure shows "Tentar de novo"; no customer shows "Nenhum cliente encontrado".
- No sideways scroll at 390 px.

## Impact

Needs the API change `feat/customers-list` (`total` on the call without `q`); a
call without `total` shows the error state. No credentials, no `VITE_*`
values, no real personal data. Out of scope (version B): available credit and
the filter chips.

## Validations executed

- `pnpm exec vitest run src/features/customers src/app`: 30 files, 620 tests passed.
- `pnpm exec playwright test e2e/customers.spec.ts`: 15 passed (axe, 390 px).
- Full gates (`pnpm format:check`, `pnpm verify`, `pnpm test:coverage`,
  `pnpm build`, `pnpm test:e2e`): see the final report of the change.
- `pnpm spec:validate`: passed.

## Related artifacts

- `openspec/changes/add-customer-list/` (proposal, design, spec, tasks)
- Related ADRs: Not applicable (local, reversible change).

## Usage

Open `/clientes` signed in as seller, sales manager or finance.

## Implementation notes

The subtitle sits above the rows, under the search, not under the page title,
because the title belongs to the shared `CustomerSearch`.
