## Why

The sales manager and finance answer questions about any order, but "Meus
pedidos" (S2-09) shows each person only the orders they created, and finance
cannot open it at all. Card S3-15 (US-010, PRD 4.2) gives them the same
`/pedidos` screen with every seller's orders, read only, while the seller keeps
seeing only their own (RN-08, decided by the API).

## What Changes

- `/pedidos` for `SALES_MANAGER` and `FINANCE` opens on "Todos os vendedores":
  the list shows every seller's orders with a "Vendedor" column, a seller filter
  ("Todos os vendedores" or one seller), and a period filter (from and to, by
  creation day). The manager may switch to "Os meus"; finance, who creates no
  order, has no such switch. The filters live in the address
  (`?visao=meus&vendedor=&de=&ate=`, beside the existing
  `?cliente=&status=&pagina=`).
- The detail of another seller's order (`/pedidos/:id`) opens read only: it
  shows who sold it and offers no action that changes the order.
- `FINANCE` gains `/pedidos` and `/pedidos/:id` and the menu item "Pedidos";
  it does not gain `/pedidos/novo` nor `/pedidos/:id/editar`.
- The menu calls the screen "Pedidos" for the manager and finance and keeps
  "Meus pedidos" for the seller. The order of the menu items does not change.
- `/pedidos/:id/editar` shows the order read only when it is not the signed-in
  person's own order.
- `SELLER` sees no seller filter, no period-by-seller view, and no "Vendedor"
  column. `ADMIN` still has no access to any `/pedidos` route.

**Business impact:** the manager follows the team's orders and finance looks
up any order without asking the seller, from the screen they already know.

**Security:** the API decides the scope from the role of the session (RN-08):
a seller who asks for every order still gets only their own, and an
administrator gets 403. The web hides what a role cannot use, but does not
enforce the scope itself. No secret is involved.

**API contract:** consumed from the S3-15 API change: `GET /api/v1/orders`
accepts `scope` (`all` | `mine`), `sellerId`, `from`, and `to`, and each item
carries `seller: { id, name }`; `GET /api/v1/orders/:id` carries `seller`;
`GET /api/v1/orders/sellers` lists the sellers, for the manager and finance
only.

**In scope:** `src/app` (routes, menu, the orders pages), the `my-orders` and
`orders` features for the new fields and filters (a sibling task of the same
card), and `e2e/my-orders.spec.ts`.

**Out of scope:** a new screen, a side panel or tabs for the manager; editing,
sending, or cancelling another seller's order; exporting the list; the admin
seeing orders.

## Capabilities

### New Capabilities

- `orders`: who sees which orders on `/pedidos` and `/pedidos/:id` — the
  all-sellers view of the manager and finance, its seller and period filters,
  the read-only detail of another seller's order, and the routes and menu of
  each role for the orders screens.

### Modified Capabilities

None. `openspec/specs/` holds no capability yet; the S2-09 requirements of
"Meus pedidos" stay in the unarchived `add-my-orders` change.

## Impact

- Web: `src/app/route-access.ts`, `src/app/routes/my-orders-page.tsx`,
  `src/app/routes/order-edit-page.tsx`, their tests, and the orders e2e.
- Features: `src/features/my-orders` and `src/features/orders` (seller fields,
  filters, and query keys) in the sibling task.
- API: depends on the S3-15 API change; no other system changes.
