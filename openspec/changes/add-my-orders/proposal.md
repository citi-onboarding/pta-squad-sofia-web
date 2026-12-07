## Why

When a customer calls about an order, the seller calls three people to answer.
Task S2-09 (US-009) gives each seller and sales manager the list of the orders
they created, the detail of one order with what the ERP did with it, and the way
back to their drafts, which S2-06 left without an entry point. The API side is
the `add-my-orders-and-invoicing` change in the API repository (S2-09 API pull
request).

## What Changes

- Add the `my-orders` feature: Zod-validated calls to list one's own orders
  (`GET /api/v1/orders?customer=&status=&page=`) and to read one order with its
  detail fields (`GET /api/v1/orders/:id`); queries whose key carries every
  filter and the page.
- `/pedidos` ("Meus pedidos"): the page header with the "Atualizado em" badge,
  the customer filter (part of the code or name, as the S2-05 customer search),
  the status filter (the 11 statuses), the table (customer, creation date,
  total, status with its badge, ERP order number), "Continuar" on drafts to
  `/pedidos/<id>/editar`, the pagination, and the empty state "Você ainda não
  fez pedidos" with "Buscar cliente".
- The filters and the page live in the address (`?status=&cliente=&pagina=`)
  and are kept when the detail opens, when it closes, and on reload (task
  owner, 2026-12-04).
- `/pedidos/:id`: the list with the detail open in a side panel: customer,
  status, ERP order number, portal total and, when the ERP has one, the ERP
  total and the difference; the items; the status history with date and time in
  Recife, who made each change ("sistema" for the jobs), and the reason; and the
  receivables the ERP issued for the order. The panel closes on its close
  button, on Escape, and by going back to `/pedidos`; another person's order
  shows "Pedido não encontrado".
- `route-access.ts`: `/pedidos` and `/pedidos/:id` become ready, which shows
  "Meus pedidos" in the menu for `SELLER` and `SALES_MANAGER`.
- Shared: date and date-time formatting in the Recife time zone for absolute
  API dates.

**Business impact:** the seller answers the customer from the portal, finds
their drafts again, and sees when the ERP invoiced an order.

**Security:** the API returns only the signed-in person's orders, by the list
and by the address; the web adds no owner filter of its own and shows "Pedido
não encontrado" for another person's order. The cache is cleared when the
session ends (S2-02), so the next person never sees the previous person's
orders. No secret is involved.

**API contract:** consumed as published by the S2-09 API pull request: the list
answer `{ items, page, pageSize, total }`, and on `GET /api/v1/orders/:id` the
S2-06 fields plus `createdAt`, `erpOrderNumber`, `erpTotalCents`,
`erpTotalDifferenceCents`, `history`, and `receivables`. No API change here.

**In scope:** `src/features/my-orders`, `src/app/routes/my-orders-page.tsx`,
the router, `route-access.ts`, the Recife date formatting in
`src/shared/lib/datetime.ts`, and `e2e/my-orders.spec.ts`.

**Out of scope:** editing the order (S2-06; "Continuar" only leads there);
sending, retrying, forwarding, and cancelling (S2-07, S2-08); the approval
section (S2-08 has not added the field, so it does not appear); a sales manager
seeing everyone's orders; scheduling the invoiced job (S2-03); the manager app
(Sprint 3); changes to S2-01 shared components.

## Capabilities

### New Capabilities

- `my-orders`: the list of one's own orders with filters and pagination, the
  way back to drafts, and the order detail panel, also opened by its address.

### Modified Capabilities

None.

## Impact

- New feature `src/features/my-orders` (api, queries, components, types).
- `src/app/routes/my-orders-page.tsx`, `src/app/router.tsx`, and
  `src/app/route-access.ts` (two routes become ready); the S2-02 tests that
  treat `/pedidos` as not available are updated.
- `src/shared/lib/datetime.ts` gains Recife date formatting, with tests.
- `e2e/my-orders.spec.ts` and a simulated list and detail API in `e2e/support/`.
- Depends on the S2-09 API pull request for the contract, and on the S2-06 web
  pull request (not merged): this branch sits on `feat/s2-06-montar-pedido`.
