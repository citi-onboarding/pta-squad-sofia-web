## Context

See proposal.md - Why. `/pedidos` is the S2-09 "Meus pedidos" page in
`src/app/routes/my-orders-page.tsx`; its state is the address. The route map
in `src/app/route-access.ts` is the only place that says who opens what, and
the menu reads it. The API of S3-15 decides the scope from the role and adds
the seller to each order.

## Goals / Non-Goals

**Goals:**

- One screen for the three roles, the differences driven by the role of the
  session.
- The scope stays an API decision; the web never filters orders by owner.

**Non-Goals:**

- A manager-only screen, side panel, or tabs (card decision).
- Changing another seller's order.

## Decisions

- **No scope parameter in the address.** The manager and finance always ask
  for `scope=all`, with `sellerId` when a seller is chosen; the seller sends no
  scope and the API answers with their own orders. Alternative rejected: a
  "Meus pedidos / Todos" switch in the address; for finance "mine" is always
  empty, and the manager finds their own orders by choosing themselves in the
  seller filter.
- **Address names in Portuguese** (`vendedor`, `de`, `ate`), as the S2-09
  `cliente`, `status`, `pagina`. Invalid values (not a UUID, not a calendar
  day, or `de` after `ate`) are dropped before the request, as S2-09 does.
- **Menu label per role.** The route keeps one entry; the menu item gets an
  optional label per role ("Pedidos" for the manager and finance). Alternative
  rejected: two routes for the same path, which would break the single map.
- **Ownership from the session.** The page compares the order's seller with
  the signed-in person's id to offer "Continuar" and the editor; finance never
  reaches the editor because the route excludes it.
- **Finance reaches the detail only.** `/pedidos/novo` and
  `/pedidos/:id/editar` stay `SELLER` and `SALES_MANAGER`.

## Risks / Trade-offs

- [The API refuses `scope=all` for a seller] → the web never sends it for a
  seller; the e2e simulator answers as the API does.
- [The sellers list fails] → the seller filter shows only "Todos os
  vendedores" and the list keeps working.
- [The manager's own drafts on the all-sellers view] → "Continuar" stays on
  rows whose seller is the signed-in manager.
- No ADR: the change is local to the orders screens and reversible.
