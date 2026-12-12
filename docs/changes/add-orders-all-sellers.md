---
change_id: add-orders-all-sellers
date: 2026-12-11
status: in-progress
owners: [Luiz Fernando]
tags: [orders, access, manager, finance]
related_adrs: []
openspec_change: openspec/changes/add-orders-all-sellers/
---

# Orders of every seller for the manager and finance (S3-15, web)

## Objective

Let the sales manager and finance follow and look up any seller's order on the
`/pedidos` screen they know, read only, while the seller keeps seeing only
their own (US-010, PRD 4.2, RN-08).

## Change made

- `src/app/route-access.ts`: finance opens `/pedidos` and `/pedidos/:id`, but
  not `/pedidos/novo` nor `/pedidos/:id/editar`; the administrator opens none.
  A menu item may now carry a label per role (`labelOf`): "Pedidos" for the
  manager and finance, "Meus pedidos" for the seller. The order of the items is
  the same.
- `src/app/routes/my-orders-page.tsx`: gives the `my-orders` feature who is
  signed in (id and role) and keeps the view, seller, and period in the
  address (`?visao=meus&vendedor=&de=&ate=`) beside the S2-09 filters. Invalid
  values (not a UUID, not a calendar day, `de` after `ate`) are dropped before
  the request. Only the manager gets the "Os meus" switch.
- `src/app/routes/order-edit-page.tsx`: on the edit address of another seller's
  order the page shows "Pedido de outro vendedor" with "Ver o pedido" instead
  of the editor.
- The `my-orders` and `orders` features (seller fields, the seller and period
  filters, the "Vendedor" column, the read-only detail) come from the sibling
  branch `feat/s3-15-web-pedidos`, merged here.
- e2e: the orders simulator answers by role as the S3-15 API (scope, seller,
  period, `/orders/sellers`, 403 for the administrator); each simulated person
  now has an id of their own so the owner of an order is one person.

## Resulting behavior

- Seller: "Meus pedidos" as before, only their orders, no view switch, no
  seller filter, no "Vendedor" column.
- Sales manager: "Pedidos" opens on "Todos os vendedores", with the
  "Vendedor" column and the seller and period filters; "Os meus" shows only the
  manager's orders. Another seller's order has no "Continuar", its detail is
  read only, and its edit address points to the detail.
- Finance: "Pedidos" in the menu between "Clientes" and "Aprovações"; every
  seller's orders, read only; no "Novo pedido"; `/pedidos/novo` and
  `/pedidos/:id/editar` show "sem acesso".
- Administrator: no orders item; every `/pedidos` route shows "sem acesso".

## Impact

- Depends on the S3-15 API change (`scope`, `sellerId`, `from`, `to`, `seller`
  on the list and detail, `GET /api/v1/orders/sellers`). Against an API without
  it the list fails validation, because `seller` is required.
- The menu label of the manager changes from "Meus pedidos" to "Pedidos"; the
  e2e menus of `login.spec.ts` and `contracts.spec.ts` follow.
- No security boundary moves to the web: the API decides the scope (RN-08).

## Validations executed

Run locally on 2026-12-11, on the branch with both web parts merged. By the
task owner's decision, the full suites run in GitHub CI, not locally, because
several sessions shared the machine.

- `pnpm typecheck`: passed.
- `pnpm lint`: passed.
- `pnpm spec:validate` (`openspec validate --all --strict`): 21 passed, 0
  failed.
- `pnpm skills:check`: passed.
- `vitest run src/app src/features/my-orders src/features/orders
src/shared/styles/tokens.test.ts src/features/feature-boundaries.test.ts`:
  46 files, 2095 tests passed.
- `pnpm build`: passed.
- `playwright test my-orders.spec.ts login.spec.ts contracts.spec.ts`
  (chromium, a config copy on ports 4283/4284): 92 passed.
- `pnpm format:check`: every file of the branch passes Prettier as committed
  (LF); the local run fails only on CRLF line endings of this Windows checkout
  (`core.autocrlf=true`), in 601 files, including files the branch does not
  touch.
- Not run locally, left to CI: the whole `pnpm verify` and `pnpm test:coverage`
  (an earlier whole run showed only a design-token finding, since fixed, and
  two router timeouts under coverage load), and the whole `pnpm test:e2e`.

## Related artifacts

- Proposal: `openspec/changes/add-orders-all-sellers/proposal.md`
- Specification: `openspec/changes/add-orders-all-sellers/specs/orders/spec.md`
- Design: `openspec/changes/add-orders-all-sellers/design.md`
- Tasks: `openspec/changes/add-orders-all-sellers/tasks.md`
- ADR: Not applicable (local and reversible change of the orders screens).

## Usage

Sign in as a sales manager or finance and open "Pedidos". Choose a seller or a
period; the address keeps them, so a link or a reload shows the same list.

## Implementation notes

- "Os meus" drops the seller and period filters, which narrow only the view of
  every seller.
- The period is by creation day in Recife, both ends inclusive (API rule).
