---
change_id: add-contract-notices
date: 2026-12-11
status: in-progress
owners: []
tags: [contracts]
related_adrs: []
openspec_change: openspec/changes/add-contract-notices/
---

# Contract notices for the sales manager (web)

## Objective

Show the sales manager, as soon as she signs in, the contracts whose notice is due or overdue, and let her mark each one as handled (S3-16, US-022). This is the web side; the API side is a separate change.

## Change made

- Feature `contracts`: `api/contract-notices.ts` (list and `notice-handled`, answers validated with Zod, reusing the contracts list schema), `queries/contract-notices-queries.ts` and the isolated `ContractNotices` component, which receives the `ApiClient`.
- `ContractNotices` is placed only for the manager: on top of `ContractsPage` and in `RoleHomePage` at the manager's spot, next to the blocked-orders card. When S3-12's new home lands, the one line that places it moves to the new home.
- After "Marcar como tratado" the list is reloaded, so the notice leaves; a 409 shows "Este aviso já foi tratado.", other failures show a retry message.
- The e2e simulator `SimulatedContracts` also answers the notices routes.

## Resulting behavior

- Manager: block "Avisos de contrato" with customer, number, situation, "Marcar como tratado" and a "Ver contratos" link; loading, empty and error with "Tentar de novo" states.
- Seller, finance and admin: nothing shown and no call to the notices routes.

## Impact

- API contract: `GET /api/v1/contracts/notices` and `POST /api/v1/contracts/{id}/notice-handled` (provisional until the API session confirms the fields).
- No new dependency, no `VITE_*` value, no data of people. The role is checked again by the API.
- The "Precisa de você" block of the card was cut for lack of time and because it depends on S3-12's home.

## Validations executed

- `pnpm typecheck`, `pnpm lint`: pass.
- `pnpm spec:validate`: 21 passed.
- Vitest (contracts feature, routes, router): pass.
- Playwright `e2e/contract-notices.spec.ts`: 6 passed; build run by its web server.

## Related artifacts

- Proposal, specs, design and tasks: `openspec/changes/add-contract-notices/`
- ADR: Not applicable (local, reversible change)

## Usage

Sign in as the sales manager: the block is on the home and on `/contratos`.

## Implementation notes

- Who handled the notice and when are recorded by the API; the portal does not show them in this change.
