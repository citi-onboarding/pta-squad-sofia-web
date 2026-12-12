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

- **The view in the address only when it is not the default.** The manager
  and finance open on `scope=all`; the manager's "Os meus" is `?visao=meus`
  (`scope=mine`). Finance has no switch: "mine" would always be empty for a
  role that creates no order. The seller sends no scope and the API answers
  with their own orders. The seller and period filters apply only to the
  all-sellers view, so "Os meus" drops them from the address. Alternative
  rejected: no switch at all and the manager choosing themselves in the seller
  filter; the feature task of the card chose two buttons ("Todos os
  vendedores" / "Os meus", 2026-12-11).
- **Address names in Portuguese** (`visao`, `vendedor`, `de`, `ate`), as the S2-09
  `cliente`, `status`, `pagina`. Invalid values (not a UUID, not a calendar
  day, or `de` after `ate`) are dropped before the request, as S2-09 does.
- **Menu label per role.** The route keeps one entry; the menu item gets an
  optional label per role ("Pedidos" for the manager and finance). Alternative
  rejected: two routes for the same path, which would break the single map.
- **Ownership from the session.** The page compares the order's seller with
  the signed-in person's id to offer "Continuar" and the editor; on the edit
  address of another seller's order the page shows "Pedido de outro vendedor"
  with a link to the detail. Finance never reaches the editor because the
  route excludes it.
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
