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
  code, the date, and the ERP number under the name. The name breaks only
  between words. "Continuar" sits on a line of its own under them.
- The S2-01 `DataTable` gained two things:
  - an optional `after` render, drawn in the first cell after the row button,
    because a button cannot sit inside that button;
  - no space after the last shown column below 1024 px, even when hidden
    columns follow it.

  Tables whose last column is never hidden look the same as before.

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
- `DataTable` (S2-01) gained an optional slot and a narrow-screen edge fix. Its
  other uses (S2-05, S2-06) look the same, because their last column is never
  hidden. No change to the `orders` feature.
- Checked at 360, 375, and 390 px with the simulated data:
  - the customer profile (S2-05) and the order editor (S2-06, with two items)
    do not scroll sideways;
  - no name is cut or broken there;
  - only the credit card's decorative circle is clipped, on purpose.
- The S2-02 tests changed only in the page they use as not available, and in
  the menu, which now lists "Meus pedidos".

## Validations executed

Run on 2026-12-05 in a clean worktree with no `.env`, at commit `f806124`.
Every command exited with code 0.

- `pnpm format:check`: "All matched files use Prettier code style!"
- `pnpm verify` (typecheck, lint, `pnpm test`, `pnpm spec:validate`,
  `pnpm skills:check`): "Test Files 72 passed (72), Tests 1513 passed (1513)".
  OpenSpec printed "Totals: 7 passed, 0 failed (7 items)". The other checks
  printed no error.
- `pnpm test:coverage`: "Tests 1513 passed (1513)"; all files 98.7%
  statements, 96.68% branches, 98.14% functions, 99.31% lines.
- `pnpm build`: "built in 2.54s", no error.
- `pnpm test:e2e`: "158 passed", "6 skipped" (`real-api.spec.ts`, which runs
  only with real credentials). This includes the 21 tests of
  `e2e/my-orders.spec.ts`.
- `openspec validate add-my-orders --strict`: "Change 'add-my-orders' is
  valid".
- Break proofs, each reverted after the run:

  | Change made to the code                        | Test that failed                              |
  | ---------------------------------------------- | --------------------------------------------- |
  | `button` removed from the `DataTable` controls | "Continuar"                                   |
  | `status` removed from the list key             | the key tests and "Filtros"                   |
  | Escape ignored in the panel                    | "Fecha no Esc" (panel and page)               |
  | Drawer made non-modal                          | "Foco preso"                                  |
  | Query cache kept at sign-out                   | the "Só os meus" end-to-end test              |
  | Panel without its layer above the bars         | "Painel por cima"; closing with "Fechar"      |
  | "Ações" shown on a phone                       | the phone list; "Celular" at 360, 375, 390 px |
  | List badge shown on a phone                    | "Atualizado uma vez"                          |
  | No edge after the last shown column            | "Celular" at 360 px                           |
  | Full-size "Continuar" under the customer       | "Celular" at 360 px                           |
  | Panel sides back to 20 px                      | "Celular" at 360 px                           |
  | `DataTable` without the `after` slot           | its test and the page tests                   |

  Letting the customer name break anywhere fails no test. With three columns,
  the name has room at these widths, so the rule only guards a word longer than
  the space left.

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
- At 360 px the list and the panel fit with a few pixels to spare, measured
  with the test data (totals up to R$ 14.010,00). A total of R$ 100.000,00 or
  more, with a long word in the name, may make a 360 px phone scroll the list
  sideways.
- Receivable statuses `PAGO`, `EM_ABERTO`, and `VENCIDO` get Portuguese labels.
  Any other status is shown as it came.
- History times use "dd/mm hh:mm" in Recife, as the card asks. Due dates are
  calendar days (`formatCalendarDate`).
