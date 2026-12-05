---
change_id: add-my-orders
date: 2026-12-05
status: in-progress
owners: [giovannareis7]
tags: [web, orders, sprint-2]
related_adrs: [ADR-0007, ADR-0008]
openspec_change: openspec/changes/add-my-orders/
---

# My orders and the order detail panel (S2-09)

## Objective

Sellers and sales managers had no place to follow the orders they started.
"Meus pedidos" lists one's own orders with filters, and a panel shows what
happened to each order in the ERP.

## Change made

- A new feature, `src/features/my-orders`, separate from `orders` (S2-06):
  Zod schemas for the list and the detail, `listMyOrders` and `getMyOrder`,
  their query options, `OrderFilters`, `OrdersTable`, and `OrderDetailDrawer`.
- `src/app/routes/my-orders-page.tsx` renders both `/pedidos` and
  `/pedidos/:id`. The address is the state: `?cliente=&status=&pagina=` and
  the open order in the path. An invalid `status` or `pagina` is ignored.
  Closing the panel goes back to `/pedidos` with the same search.
- The list query key is `["my-orders", "list", { customer, status, page }]`,
  without `placeholderData`, so rows of another filter never show. The detail
  key is `["my-orders", id]`, and a `404` is not retried.
- The panel is the Base UI Drawer, modal, from the right. It has a "Fechar"
  button. It sits above the layout's top bar and tab bar (`z-30` over
  `z-20`). Its tables have no scrolling wrapper: the unit goes under the
  description. On a phone, the panel's sides are 16 px and its cells are 8 px
  apart.
- Below 1024 px the list keeps Cliente, Total, and Status. "Data",
  "Nº do ERP", and "Ações" are secondary columns. The customer cell shows the
  code, the date, and the ERP number under the name. "Continuar" sits on a
  line of its own under them, with 8 px sides there.
- The customer name breaks only between words (`overflow-wrap: break-word`,
  never `word-break: break-all`). Below 1024 px the name is a block of width 0
  and minimum width 100%, so it adds nothing to the column's width: a word
  breaks inside only when it alone does not fit, as "Eletrometalúrgica" next to
  a total of R$ 150.000,00 at 360 px.
- **Change to the S2-01 `DataTable` (shared design system), decided by the
  task owner in this task on 2026-12-05, not agreed beforehand with the design
  system's owner:**
  - an optional `after` render on a column, drawn in the first cell after the
    row button. Why: "Continuar" must sit under the customer on a phone, and a
    button cannot sit inside the row button. Tables that do not pass it render
    the same HTML as before;
  - an option, `flushEndWhenNarrow` (off by default), that removes the 16 px
    after the last shown column below 1024 px when hidden columns follow it.
    Why: in this list "Ações" is hidden on a phone, so "Status" kept 16 px after
    it, and at 360 px the list scrolled sideways. Only "Meus pedidos" turns it
    on.
  - A first version removed that space in every table. Measured before and
    after, it moved the columns of the S2-05 títulos table and of the S2-06
    read-only items table by 12 to 17 px on a phone, so the task owner kept it
    to this list. With the option, those tables are identical to before (see
    "Impact").

- The list header hides "Atualizado em" below 760 px, where the layout's top
  bar already shows it.
- `src/shared/lib/datetime.ts` gained `formatRecifeDate` and
  `formatRecifeDayTime`. They show absolute API dates in Recife time.
- `/pedidos` and `/pedidos/:id` are ready in `route-access.ts`. The S2-02 tests
  that used `/pedidos` as the page not available yet now use FINANCE on
  `/aprovacoes`, in both the unit and the end-to-end tests.

## Resulting behavior

- The list shows the customer, the date, the total, the status, and the ERP
  number of one's own orders. The header shows when the ERP last synced.
- "Continuar" on a draft opens the editor, not the panel.
- The customer filter applies 300 ms after typing, from 2 characters. The
  status filter is one status at a time. A new filter starts again from page 1,
  and a reload keeps the filters.
- With no orders, with or without a filter, the screen says "Você ainda não fez
  pedidos" and offers "Buscar cliente".
- A click or Enter on a row opens the panel. The panel shows the items, the
  history ("sistema" when the ERP job acted), the receivables, and the ERP
  total: "a mais", "a menos", or "o mesmo total do portal". Escape, "Fechar",
  the browser's back, and a click outside it on a wide screen close it and
  keep the filters. The focus enters the panel when it opens and stays inside.
  When it closes, the focus returns to the row, and no part of the page stays
  `aria-hidden` or `inert`.
- On a phone the panel covers the whole screen, including the top bar and the
  tab bar, so a tap where the tab bar is neither follows nor focuses the tab.
- At 360, 375, and 390 px nothing scrolls sideways: not the page, not any
  table, not the panel. "Continuar" and each word of a customer name stay
  whole.
- Another person's order, or a missing one, shows "Pedido não encontrado". Any
  other failure shows "Pedido indisponível" with "Tentar de novo".
- A person who signs in after another never sees that person's orders. The
  session clears the query cache when it ends.
- FINANCE has no "Meus pedidos" in the menu and gets the no-access screen.

## Impact

- Needs the S2-09 API (`feat/s2-09-meus-pedidos` of the API repository):
  `GET /api/v1/orders` with filters and pages, and the new detail fields of
  `GET /api/v1/orders/:id`. Against an older API, the list answers `404`, and
  the panel fails its Zod check and shows "Pedido indisponível".
- `DataTable` (S2-01) gained an optional slot and an option for the
  narrow-screen edge, both off unless a table passes them. Only "Meus pedidos"
  passes them. No change to the `orders` or `customers` features.
- The S2-05 and S2-06 tables do not change. Every cell of the customer
  profile's two tables (C0001) and of a read-only order's items table was
  measured (position and width of the cell and of its text, 21 cells) before
  (`9fa6d9e`) and after (`7007ec3`): identical at 360, 390, and 1280 px. The
  end-to-end test "Outras tabelas como antes" keeps it so at 360 and 390 px.
  The `/design-system` page and the overdue table are not affected: their last
  column is never hidden.
- Checked at 360, 375, and 390 px with the simulated data:
  - the customer profile (S2-05) and the order editor (S2-06, with two items)
    do not scroll sideways;
  - no name is cut or broken there;
  - only the credit card's decorative circle is clipped, on purpose.
- The S2-02 tests changed only in the page they use as not available, and in
  the menu, which now lists "Meus pedidos".

## Validations executed

Run on 2026-12-05 in a clean worktree with no `.env`, at commit `7007ec3`
(the last code commit; later commits change only documentation). Every
command exited with code 0.

- `pnpm format:check`: "All matched files use Prettier code style!"
- `pnpm verify` (typecheck, lint, `pnpm test`, `pnpm spec:validate`,
  `pnpm skills:check`): "Test Files 72 passed (72), Tests 1515 passed (1515)".
  OpenSpec printed "Totals: 7 passed, 0 failed (7 items)". The other checks
  printed no error.
- `pnpm test:coverage`: "Tests 1515 passed (1515)"; all files 98.7%
  statements, 96.69% branches, 98.14% functions, 99.31% lines.
- `pnpm build`: "built in 932ms", no error.
- `pnpm test:e2e`: "161 passed", "6 skipped" (`real-api.spec.ts`, which runs
  only with real credentials). This includes the 24 tests of
  `e2e/my-orders.spec.ts`.
- `openspec validate add-my-orders --strict`: "Change 'add-my-orders' is
  valid".
- Break proofs, each reverted after the run:

  | Change made to the code                        | Test that failed                                                                |
  | ---------------------------------------------- | ------------------------------------------------------------------------------- |
  | `button` removed from the `DataTable` controls | "Continuar"                                                                     |
  | `status` removed from the list key             | the key tests and "Filtros"                                                     |
  | Escape ignored in the panel                    | "Fecha no Esc" (panel and page)                                                 |
  | Drawer made non-modal                          | "Foco preso"                                                                    |
  | Query cache kept at sign-out                   | the "Só os meus" end-to-end test                                                |
  | Panel without its layer above the bars         | "Painel por cima"; closing with "Fechar"                                        |
  | "Ações" shown on a phone                       | the phone list; "Celular" at 360, 375, 390 px                                   |
  | List badge shown on a phone                    | "Atualizado uma vez"                                                            |
  | Full-size "Continuar" under the customer       | "Celular" at 360 px                                                             |
  | Panel sides back to 20 px                      | "Celular" at 360 px                                                             |
  | `DataTable` without the `after` slot           | its test and the page tests                                                     |
  | Name without width 0 below 1024 px             | "Nome com palavra longa" (348 > 320 px)                                         |
  | Name with `word-break: break-all`              | "Lista no celular" and "Nome com palavra longa"                                 |
  | "Continuar" with 16 px sides under the name    | "Nome com palavra longa" (323 > 320 px)                                         |
  | The list without `flushEndWhenNarrow`          | "Nome com palavra longa" (323 > 320 px)                                         |
  | The edge removed in every table, as before     | "Outras tabelas como antes" at 360 and 390 px, and the `DataTable` default test |

  The proofs before `7007ec3` ran on the commit where each was added; the last
  two ran at `7007ec3`.

## Related artifacts

- Proposal: `openspec/changes/add-my-orders/proposal.md`
- Specification: `openspec/changes/add-my-orders/specs/my-orders/spec.md`
- Design: `openspec/changes/add-my-orders/design.md`
- Tasks: `openspec/changes/add-my-orders/tasks.md`
- ADRs:
  - ADR-0007 (design system, Base UI);
  - ADR-0008 (portal session, cache cleared at sign-out).
- No new ADR. The change follows decisions those ADRs already made, and it is
  local and reversible.

## Usage

Sign in as a seller or a sales manager and open "Meus pedidos" in the menu, or
`/pedidos`. A link such as `/pedidos/<id>?status=INVOICED` opens the list with
that filter and the order's panel.

## Implementation notes

- While the modal panel is open, the page behind it is hidden from the
  accessibility tree. Tests look for the list with `{ hidden: true }`. The
  router test waits for the layout the same way.
- In jsdom, Base UI's focus guards return the focus to the panel on the next
  tick, so the "Foco preso" test waits for that.
- Chrome reports "Blocked aria-hidden on an element because its descendant
  retained focus" only while its accessibility tree is on, as with DevTools
  open. The end-to-end tests turn it on through CDP (`Accessibility.enable`)
  and read the browser log. The warning came from the tab bar, which sat above
  the panel and took the focus while `#root` was `aria-hidden`.
- At 360 px the list fits with 0 to a few pixels to spare with a total of
  R$ 150.000,00 and a word that alone does not fit. A total of R$ 1.000.000,00
  or more was not measured.
- The new end-to-end test "Outras tabelas como antes" first looked at every
  row of the profile, including the overdue table, whose last column has had
  no space after it since S2-01; it was corrected (in its own commit) to look
  only at rows where hidden columns follow the last shown one.
- Receivable statuses `PAGO`, `EM_ABERTO`, and `VENCIDO` get Portuguese labels.
  Any other status is shown as it came.
- History times use "dd/mm hh:mm" in Recife, as the card asks. Due dates are
  calendar days (`formatCalendarDate`).
