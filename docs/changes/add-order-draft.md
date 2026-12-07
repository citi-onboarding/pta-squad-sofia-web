---
change_id: add-order-draft
date: 2026-12-04
status: in-progress
owners: [giovannareis7]
tags: [web, orders, credit, sprint-2]
related_adrs: [ADR-0007]
openspec_change: openspec/changes/add-order-draft/
---

# Order draft screens (S2-06)

## Objective

Let a seller or sales manager build an order once, with active ERP products at
their list price, and see the total against the available credit while building
it, instead of a spreadsheet retyped into the ERP (US-005).

## Change made

- `orders` feature: Zod schemas and calls to create, read, and cancel a draft,
  add, change, and remove items (with `expectedVersion`), and search active
  products; queries with the keys `["orders", id]` and
  `["products", "search", q]`; one map from API error `code` to message.
- Components: the product search (Base UI combobox, as the S2-05 customer
  search), the items table, the summary (color field and the fixed strip on
  small screens), the cancellation with a reason, and the editor, with a slot
  for the S2-07 send area.
- Pages in `src/app`: `/pedidos/novo` creates the draft once (a ref guards
  StrictMode's second effect) and replaces the address with
  `/pedidos/<id>/editar`; without `cliente` it asks "Para qual cliente?" with
  the S2-05 customer search. `route-access.ts` marks both routes ready for
  `SELLER` and `SALES_MANAGER`, which puts "Novo pedido" in their menu.
- S2-05 `CustomerSearch` gains an optional `title` (default "Clientes"), so the
  new order step has one level-1 heading and the customers screen is unchanged.
- Every change round-trips through the API: the screen shows the order the API
  returns and computes no total, subtotal, or price, except the excess in the
  limit notice.
- **Task owner's screen decisions (2026-12-03):**
  1. "Para qual cliente?" when `/pedidos/novo` has no customer, with creation
     errors shown above the same customer choice.
  2. Messages for the API codes the card does not cover (for example
     `order_not_found`, `customer_not_found`); anything else is "Não foi
     possível salvar agora. Tente de novo em instantes.".
  3. The failure message stays in view while the page scrolls, below the phone
     header, also after the order reloads, until the next change or "Fechar".
  4. The total and the available credit always visible: a sticky side column
     from 1200 px, a fixed strip with "Total" and "Disponível" below it, above
     the phone tab bar.
  5. The limit notice only with at least one item and `totalCents >
availableCents`; it blocks nothing.
  6. An order that is not a draft opens read-only, with "Só o rascunho pode ser
     editado".
  7. Cancelling asks a required reason, then the toast "Rascunho cancelado." and
     the customer's profile.
- Texts from the prototype: "Para qual cliente?", "Adicionar produto", "Nenhum
  item ainda", "Resumo do pedido", "Disponível", "Remover", and "Fechar". From
  the S2-05 patterns: "Tentar de novo", the load failure wording ("Não foi
  possível abrir o pedido agora. Tente de novo."), and the "Atualizado em"
  badge.

## Resulting behavior

- From a customer's "Novo pedido", one draft is created and the address becomes
  `/pedidos/<id>/editar`; a reload creates no other draft.
- `/pedidos/novo` without a customer asks "Para qual cliente?"; a customer not
  found or not active shows the card's message above the customer choice.
- The product search suggests from 2 characters, 300 ms after the last key,
  and offers only results of the text in the field.
- Including, changing, and removing items sends the order's version and shows
  the order returned; quantities outside 1–9999 are refused on screen.
- `version_conflict`, `item_not_found`, and `not_draft` show their message and
  reload the order; the message stays in view until the next change or
  "Fechar".
- The total and the available credit stay on screen on a phone and on a wide
  screen; above the limit, an attention notice shows the excess.
- A draft is cancelled with a reason; an order that is not a draft is
  read-only; another person's or an unknown order shows "Pedido não
  encontrado".
- Finance has no "Novo pedido"; no button on the screen uses the orange
  variant (reserved for S2-07's "Enviar ao ERP").
- At 390 px the page has no horizontal scroll, the items table fits, and
  "Remover" stays on one line in each item (the S2-01 `Button` wraps anywhere;
  the items table keeps this label whole, task owner, 2026-12-04).

## Impact

- Depends on the S2-05 web pull request (#10): this branch sits on
  `feat/s2-05-busca-ficha` for `formatCents`, the date helpers,
  `useDebouncedValue`, the customer search, and the last sync query.
- Consumes the S2-06 API routes (orders, items, cancel, products) as published
  by `pta-squad-sofia-api` #21; working end to end also needs the S2-05 API
  pull request, `pta-squad-sofia-api` #18.
- Routes and navigation: `/pedidos/novo` and `/pedidos/:id/editar` are ready for
  sellers and sales managers; "Novo pedido" appears in their menu and phone tab
  bar. S2-02 tests that expected the menu without it were updated
  (`route-access.test.ts`, `router.test.tsx`, `app-layout.test.tsx`,
  `e2e/login.spec.ts`).
- S2-05 component changed only by the optional `title` of `CustomerSearch`. No
  shared component changed.
- Known risk outside this change: the S2-05 `CustomerSearch` still shows the
  previous text's results during the 300 ms pause, the defect fixed here in the
  product search; left for a separate fix.
- Each browser tab asks to sign in (S2-02 session storage), so two tabs on one
  draft need two sign-ins; the version check covers it.

## Validations executed

Run on 2026-12-04 in a clean worktree with no `.env`, at the last code commit
`75c5a40`; every command exited with code 0.

- `pnpm format:check`: "All matched files use Prettier code style!"
- `pnpm verify` (typecheck, lint, `pnpm test`, `pnpm spec:validate`,
  `pnpm skills:check`): "Test Files 67 passed (67), Tests 1424 passed (1424)";
  OpenSpec "Totals: 6 passed, 0 failed (6 items)"; the other checks printed no
  error.
- `pnpm test:coverage`: "Tests 1424 passed (1424)"; all files 98.72%
  statements, 97.06% branches, 98.38% functions, 99.42% lines.
- `pnpm build`: "built in 997ms", no error.
- `pnpm test:e2e`: "137 passed", "6 skipped" (`real-api.spec.ts`, which runs
  only with real credentials), including the 17 tests of
  `e2e/new-order.spec.ts`.
- `openspec validate --all --strict`: "Totals: 6 passed, 0 failed (6 items)",
  including `add-order-draft`.
- Manual, with the real local API: the timed script of 10 items took 02:20
  (under 3 minutes); the two-tab conflict answered `409` `version_conflict`,
  reloaded the order, and kept "O pedido mudou em outra aba" in view.

## Related artifacts

- [Proposal](../../openspec/changes/add-order-draft/proposal.md)
- [Spec](../../openspec/changes/add-order-draft/specs/orders/spec.md)
- [Design](../../openspec/changes/add-order-draft/design.md)
- [Tasks](../../openspec/changes/add-order-draft/tasks.md)
- [ADR-0007](../adr/0007-design-system.md)
- ADR: Not applicable. The screens follow ADR-0007 (Base UI behavior and
  DESIGN.md tokens), the S2-02 route map and session, and the API contract as
  published; no data contract, dependency, provider, or security rule is
  introduced. The task owner's screen decisions and the optional `title` of
  `CustomerSearch` are local and reversible, recorded in the design and here.

## Usage

Sign in as a seller or sales manager and choose "Novo pedido" in the menu, or
"Novo pedido" on an active customer's profile
(`/pedidos/novo?cliente=<code>`). A draft is reopened at
`/pedidos/<id>/editar`.

## Implementation notes

- Changes are queued: each one waits for the previous and sends the version it
  returned, so fast edits do not conflict with each other.
- A quantity field restarts when the order version changes (its key includes
  `contentVersion`), so a reloaded order shows the API's quantities.
- The send area is a `ReactNode` slot filled by the page, because S2-07's
  feature cannot be imported by `orders`.
