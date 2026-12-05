## Why

DistriLux sellers write orders on a spreadsheet without product codes, and
someone retypes them into the ERP: wrong items, wrong quantities, and duplicated
orders are common. Task S2-06 (US-005) lets a seller or sales manager build the
order once, with active ERP products at their list price, seeing the total and
the available credit while building it. The API side is the `add-order-draft`
change in the API repository (S2-06 API pull request).

## What Changes

- Add the `orders` feature: Zod-validated calls to create a draft, read it, add,
  change, and remove items, cancel it, and search active products; queries with
  the key `["orders", id]`.
- `/pedidos/novo?cliente=<code>` creates the draft once and replaces the address
  with `/pedidos/<id>/editar`, so a reload creates no other draft.
- `/pedidos/novo` without a customer asks "Para qual cliente?" with the S2-05
  customer search; choosing one continues to `/pedidos/novo?cliente=<code>`
  (task owner's screen decision). The S2-05 `CustomerSearch` gains an optional
  title (default "Clientes"), so the customers screen does not change (task
  owner, 2026-12-03).
- `/pedidos/:id/editar`: the customer, the product search (Base UI combobox,
  as the S2-05 customer search) with the "Atualizado em" badge, the items table
  with quantity, sale unit, unit price, and subtotal, the total in the color
  field, the available credit, the limit notice (only a warning), cancelling the
  draft with a reason, and the reserved `<section aria-label="Envio do pedido">`
  for S2-07.
- The total and the available credit stay on screen: a sticky side column on
  wide screens and a compact fixed strip on small ones (task owner's screen
  decision).
- An order that is not a draft opens read-only, with "Só o rascunho pode ser
  editado" (task owner's screen decision).
- Each API error `code` maps to the card's message, or to the task owner's
  message where the card has none.
- `route-access.ts`: `/pedidos/novo` becomes ready (which shows "Novo pedido" in
  the menu and the phone tab bar) and `/pedidos/:id/editar` is added, both for
  `SELLER` and `SALES_MANAGER`.

**Business impact:** the order is built once, with ERP codes and prices; the
screen warns when the total passes the available credit but blocks nothing
(the send in S2-07 does).

**Security:** the web never sends a price (RN-04); ownership, portfolio,
`DRAFT`, and version are checked by the API, and the screen shows "Pedido não
encontrado" for another person's order. No secret is involved.

**API contract:** consumed as published by the S2-06 API pull request:
`availableCents`, `contentVersion` sent as `expectedVersion` (in the URL for
`DELETE`), error `code`s, cancellation answering `200` with the order. No API
change.

**In scope:** `src/features/orders`, `src/app/routes/new-order-page.tsx`,
`src/app/routes/order-edit-page.tsx`, `route-access.ts`, the router, and
`e2e/new-order.spec.ts`.

**Out of scope:** sending to the ERP, the credit check on send, price changes,
and any orange button (S2-07); cancelling blocked or refused orders and
forwarding to finance (S2-08); "Meus pedidos", `/pedidos`, `/pedidos/:id`, and
"Continuar" (S2-09); PDF orders and meters-to-rolls conversion (Sprint 3);
discounts or typed prices (RN-04); changes to S2-01 shared components and to
the mobile app; any change to the customers feature beyond the optional title
of `CustomerSearch`.

## Capabilities

### New Capabilities

- `orders`: building an order draft on the web: creating it for a customer,
  searching products, changing its items, seeing the total against the
  available credit, cancelling it, and the area reserved for sending.

### Modified Capabilities

None.

## Impact

- New feature `src/features/orders/`; two pages and two route map entries in
  `src/app`; the router gains both screens.
- `src/features/customers/components/customer-search.tsx` (S2-05) gains an
  optional `title` prop; without it the customers screen is unchanged.
- Depends on #9 (S2-02) and the S2-05 web branch: this branch sits on
  `feat/s2-05-busca-ficha` to reuse `formatCents`, the date helpers,
  `useDebouncedValue`, and the customer search.
- Consumes the S2-06 API routes `POST/GET /api/v1/orders`, the item routes,
  `POST /api/v1/orders/:id/cancel`, and `GET /api/v1/products?q=`.
- S2-02 tests that treat `/pedidos/novo` as not yet available, or the menu
  without "Novo pedido", change with it.
