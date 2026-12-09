## Context

The route map of S2-02 already lists `/pedidos` ("Meus pedidos" in the menu)
and `/pedidos/:id` for `SELLER` and `SALES_MANAGER`, with `ready: false`. S2-01
gives `DataTable` (a row button in the first cell, Enter works, clicks on other
controls in the row do not open the row), `StatusBadge` with the 11 statuses,
`PageHeader`, `EmptyState`, `Skeleton`, and `LastSyncBadge`. S2-05 gives the
customer search pattern (300 ms pause, 2 characters) and `useLastSync`. S2-06
gives `/pedidos/:id/editar`. The session clears the query cache and the search
memory when it ends (S2-02). This branch sits on `feat/s2-06-montar-pedido`.
See proposal.md for the motivation.

## Goals / Non-Goals

**Goals:**

- One page for `/pedidos` and `/pedidos/:id`, whose state (filters, page, open
  order) is entirely in the address.
- A query key that changes with every input of the list request.
- The detail in the Base UI Drawer, modal, so it traps the focus and closes on
  Escape without code of ours.

**Non-Goals:**

- Any change to the S2-01 shared components or to the `orders` feature, except
  the two `DataTable` changes described below: the optional slot after the row
  button and an option to keep no space after the last shown column on narrow
  screens, turned on only by the "Meus pedidos" list. The task owner decided
  them in this task (2026-12-05); they were not agreed beforehand with the
  design system's owner, who should review them in the pull request. Without
  the option, every other `DataTable` (S2-05, S2-06) looks as before.
- Showing actions (send, cancel) in the panel: S2-07 and S2-08.

## Decisions

### Feature `my-orders`, separate from `orders`

`src/features/my-orders` has its own `types/my-orders.ts` (Zod schemas for the
list and the detail), `api/list-my-orders.ts` and `api/get-my-order.ts`,
`queries/my-orders-queries.ts`, and `components/orders-table.tsx`,
`components/order-filters.tsx`, `components/order-detail-drawer.tsx`, as the
card names them. Features do not import each other, so the detail schema repeats
the S2-06 order fields it shows. Rejected: reading the order through the
`orders` feature (a feature import) or moving the order schema to `shared`
(changes S2-06 code for a reading screen).

### The address is the state

`my-orders-page.tsx` (app layer) reads `status`, `cliente`, and `pagina` from
the search parameters and the order id from the path, and hands them to the
feature with callbacks that write the address: a filter change replaces the
address and drops `pagina`; a page change pushes it; opening a row pushes
`/pedidos/<id>?<same search>`; closing pushes `/pedidos?<same search>`.
`/pedidos` and `/pedidos/:id` both render this page. An invalid `status` or
`pagina` in the address is ignored (all statuses, page 1) instead of asking the
API for a `400`. Rejected: filter state in React state or in the S2-02 search
memory (a reload would lose it; task owner, 2026-12-04: filters in the
address).

### Customer filter

The field keeps what is typed; the address and the request get the text after a
300 ms pause (`useDebouncedValue`) and only from 2 characters, as the S2-05
customer search; the API ignores case and accents. Rejected: sending every
keystroke.

### Status filter

A native `select` with "Todos os status" and the 11 labels from
`ORDER_STATUSES`, one status at a time, as the prototype (task owner,
2026-12-04). The API accepts several; one is enough for the card's scenarios.

### Empty list

The card's empty state ("Você ainda não fez pedidos" with "Buscar cliente") is
shown whenever the API returns no order, filters or not (task owner,
2026-12-04). Rejected: a separate "no orders with these filters" message.

### "Só os meus" in the portal

The owner filter is the API's (its "Só os meus" and "Dono" tests). The portal's
part is never to show orders kept from the previous session: the session clears
the query cache when it ends (S2-02), and the end-to-end test signs out Patrícia
and signs in Fernanda (task owner, 2026-12-04).

### Query key

`["my-orders", "list", { customer, status, page }]` and
`["my-orders", id]`. The list does not keep the previous page's data while the
next loads (no `placeholderData`), so rows of another filter never show; the
table shows its skeleton instead. A `404` on the detail is not retried.

### Detail panel

`Drawer.Root` controlled by the presence of the id in the path, modal (focus
trap, Escape, backdrop), from the right on wide screens and full width at 390
px; `Drawer.Title` names it after the customer, and a labelled close button.
Closing through Base UI calls the page's close callback, which changes the
address. The items, history, and receivables are lists of definitions and small
tables that wrap within the panel width.

### List below 1024 px

Below 1024 px "Data", "Nº do ERP", and "Ações" are secondary columns, hidden as
the S2-05 tables do; the customer cell shows the code, the date, and the ERP
number under the name, only below 1024 px. The name breaks only between words
(`overflow-wrap: break-word`, not the `anywhere` of the table's main column),
so a long word widens the column instead of breaking. Measured at 360 px (320
px of content): longest word 100 + largest total 96 + widest badge word 90 +
two 16 px gaps = 318.

A word longer than the space left (such as "Eletrometalúrgica" next to a total
of R$ 150.000,00 at 360 px) must still not widen the table. Below 1024 px the
name is a block of width 0 and minimum width 100%: it adds nothing to the
column's minimum or preferred width, takes the width the column gets, and
`overflow-wrap: break-word` breaks inside a word only when that word alone does
not fit. Never `word-break: break-all`, which would break words that fit. From
1024 px the name keeps its natural width. "Continuar" under the customer then sets that
column's minimum, so it has 8 px sides there instead of 20 (the shared Button
has no smaller size); with it, the three columns fit at 360 px with a total of
R$ 150.000,00.

The last shown column ("Status") would keep 16 px after it, because the hidden
"Ações" column is the last one, so the shared `last:pr-0` does not reach it.
`DataTable` gains an option, `flushEndWhenNarrow`, that removes that space
below 1024 px; only this list turns it on. Turned on for every table, it moved
the columns of the S2-05 títulos table and of the S2-06 read-only items table
by 12 to 17 px on a phone (measured before and after at 360 and 390 px), so the
task owner kept it to this list (2026-12-05). Rejected: the change for every
table (changes S2-05 and S2-06 screens without their owner).

"Continuar" cannot sit inside the row button that fills the first cell, so
`DataTable` gains an optional `after` render on its columns, drawn in the first
cell after the row button; a click on it does not open the row, as any control.
Only below 1024 px; from 1024 px the "Ações" column shows it, so the button
exists twice in the DOM and CSS shows one. The place, under the customer, is
the task owner's (2026-12-05); the slot and the two buttons are how this design
gets there. Rejected: "Continuar" under the status badge (not where the task
owner asked).

### Panel above the portal's bars

The layout's top bar and tab bar are `z-20`; the panel's backdrop and popup get
a higher layer, so they cover both bars. Before, the top bar covered "Fechar" at
390 px and the tab bar took taps while the page was `aria-hidden`, so the
focused tab link sat inside a hidden `#root` (Chrome: "Blocked aria-hidden on an
element because its descendant retained focus"). On a phone the panel takes the
whole screen, so a tap where the tab bar is lands on the panel itself; on a wide
screen a click on the backdrop closes it. The task owner chose the panel above
the bars (2026-12-05); that the tab bar is then out of reach on a phone follows
from it. On a phone
the panel's side padding is 16 px and its table cells are 8 px apart. Rejected:
keeping the bars usable with a non-modal panel (a screen reader would reach the
page behind it).

### Panel tables below 760 px

With five columns, the receivables table needed 325 px of the 328 px the panel
leaves at 360 px on Windows, and 330 px with the fonts of the Linux CI, so it
scrolled sideways there (`362 > 360`). Measuring pixel by pixel on one system
is not a margin. Below 760 px the panel's tables follow the list's pattern: the
secondary columns are hidden and their content goes under the first column.

- Items: "Produto" (the description; under it the code and the unit, and
  "<quantity> × <unit price>") and "Subtotal". From 760 px: "Código",
  "Descrição", "Qtd.", "Preço", and "Subtotal", as before.
- Receivables: "Número" (under it "Parcela <installment> · vence <due date>"),
  "Valor", and "Status". From 760 px: "Número", "Parcela", "Valor",
  "Vencimento", and "Status", as before.

Which columns are secondary, and the words under the first column, are the
developer's choice for this fix (2026-12-05), following the task owner's rule:
the panel as the other tables, with at least 16 px left at 360 px. The
end-to-end test measures each panel table at its narrowest (`width:
min-content`) and requires at least 16 px less than the width it has, so a
table that fits by a few pixels fails on any system. The S2-01 `DataTable` and
the S2-05 and S2-06 tables do not change: the panel's tables are its own.

### "Atualizado em" once on a phone

Below 760 px the layout's top bar already shows the badge, so the list header
hides its own there (`max-tablet:hidden`).

### Dates in Recife

`src/shared/lib/datetime.ts` gains `formatRecifeDate(iso)` (dd/mm/yyyy) and
`formatRecifeDayTime(iso)` (dd/mm hh:mm), both parsing with `parseAbsolute`.
Due dates use `formatCalendarDate`. Rejected: formatting in the feature (the
Recife formatter of `LastSyncBadge` is private to it).

### ERP difference text

"O ERP registrou <ERP total>, <|difference|> a mais que o portal" when positive,
"a menos" when negative, and "o mesmo total do portal" when zero; nothing when
there is no ERP total (task owner, 2026-12-04).

## Risks / Trade-offs

- [`/pedidos` and `/pedidos/:id` are two routes of the map] → React keeps the
  same page between them (checked in the browser: closing returns the focus to
  the row that opened the panel).
- [S2-07 and S2-08 may add fields to `GET /api/v1/orders/:id`] → the detail
  schema is not strict, so new fields are ignored.
- [Receivable statuses come as ERP words] → `PAGO`, `EM_ABERTO`, and `VENCIDO`
  get Portuguese labels; any other word is shown as it came.

## Migration Plan

Front-end only. Deploy with the S2-09 API (the list route and the detail fields
must exist first). Rollback: revert this change; `/pedidos` returns to "not
available".
