## Context

The web has the S2-01 components (ADR-0007), the S2-02 route map, session, and
layout (#9, not merged), and the S2-05 customers feature with the Base UI
customer search, `formatCents`, `formatCalendarDate`, `useDebouncedValue`, and
the last sync query. This branch sits on `feat/s2-05-busca-ficha` for them. The
API contract comes from the S2-06 API pull request (`orders.schemas.ts`,
`products.schemas.ts`, error `code` extensions). Features cannot import each
other; `src/app` composes them (AGENTS.md).

## Goals / Non-Goals

**Goals:**

- One draft per `/pedidos/novo?cliente=<code>` visit, with no history entry left.
- A work screen where every change round-trips through the API and the screen
  shows what the API returns: no total, subtotal, or price is computed on
  screen, except the excess in the limit notice.
- The send area ready for S2-07 without any coupling between features.

**Non-Goals:**

- Optimistic updates, offline drafts, or local storage of the draft.
- Any S2-07, S2-08, or S2-09 behavior; any change to shared components or to
  the customers feature.

## Decisions

### Feature layout

`src/features/orders/` follows `customers`: `types/order.ts` (Zod schemas
mirroring the API, strict in tests), `api/` (`create-order.ts`, `get-order.ts`,
`add-item.ts`, `change-item.ts`, `remove-item.ts`, `cancel-order.ts`,
`search-products.ts`), `queries/orders-queries.ts` (key `["orders", id]`;
products `["products", "search", q]`), `api/order-errors.ts` (code → message),
and the components `product-search.tsx`, `order-items-table.tsx`,
`order-summary.tsx`, `cancel-draft.tsx`, and `order-editor.tsx` (the screen,
with a slot for the send area).

### Creating once

`new-order-page.tsx` calls the create mutation from an effect guarded by a ref
keyed by the customer code, so StrictMode's second run does not post again, and
navigates with `replace: true` to `/pedidos/<id>/editar`. Alternative rejected:
creating on a button click; the card asks the link from the profile to land on
the draft directly.

### "Para qual cliente?" (task owner, 2026-12-03)

Without `cliente`, `new-order-page.tsx` renders "Novo pedido" as an eyebrow
and the S2-05 `CustomerSearch` titled "Para qual cliente?", given the role and
an `onSelect` that navigates with `replace` to `/pedidos/novo?cliente=<code>`.
`CustomerSearch` drew its own page title, "Clientes"; composing it as it was
would give the page that title or two level-1 headings. It gains an optional
`title` prop (default "Clientes"), so the customers screen does not change
(task owner, 2026-12-03). Rejected: the same change in the S2-05 pull request
(already open), and keeping "Clientes" as the title of this step. The page is in `src/app`, so neither feature
imports the other. When creation fails (`customer_not_found`,
`customer_not_active`, or an unknown failure), the page shows the message in an
error notice above the same customer choice, so the person can choose another
customer. Alternatives rejected: redirecting to `/clientes` (the menu button
would land on another screen without explanation) and a message with a link.

### Every change from the API

Mutations send `expectedVersion` from the cached order and put the returned
order into the `["orders", id]` cache. A `version_conflict`, `item_not_found`,
or `not_draft` shows its message and invalidates the query, so the screen
reloads the order. Messages come from one map of codes (card messages, and the
task owner's for codes the card does not cover, 2026-12-03); anything else is
"Não foi possível salvar agora. Tente de novo em instantes.". Quantity is
checked on screen with the same rule (integer 1–9999) before any request. The
load failure follows the S2-05 profile: "Não foi possível abrir o pedido agora.
Tente de novo." with "Tentar de novo".

### Failure message in view (task owner, 2026-12-03)

The manual test with the real API found the conflict message rendered at the
top of the editor column, out of view when the page was scrolled down to the
items: the order reloaded, but the person did not see why. The failure message
is now sticky at the top of the view (below the phone header, which is sticky
too), with a "Fechar" button, and it goes away at the next change or when
closed. It applies to every failure message of the editor. Rejected: scrolling
to the message and focusing it (the person loses their place in the list, and
the message leaves the view when they scroll back), and moving it into the
summary area (the phone strip would grow).

### Adding and changing items

Choosing a product in the search shows it with a quantity field labeled with
its sale unit and a secondary "Incluir" button; Enter in the field also
includes. Each line has a quantity field (committed on Enter or when the field
loses focus, only if the value changed and is valid) with the unit next to it,
and a ghost "Remover" button whose accessible name includes the product. No
button uses the primary (orange) variant (DESIGN.md: the orange button of this
screen is S2-07's "Enviar ao ERP").

### Summary always visible (task owner, 2026-12-03)

From the `desktop` breakpoint (1200 px) the page has two columns, as the
customer profile: items on the left and a sticky summary column on the right
(color field with the total, available credit, the limit notice). Below it, a
compact strip with "Total" and "Disponível" is fixed at the bottom of the
viewport, above the phone tab bar where the tab bar exists (below 760 px), and
the page gets bottom padding of the strip's height so nothing is covered. The
full summary and the notice stay in the page flow. The 1200 px choice follows
the profile layout; 1024 px left too little room for the items table next to a
20 rem column.

### Limit notice (task owner, 2026-12-03)

Shown when the order has at least one item and `totalCents > availableCents`;
the excess is `totalCents − availableCents`, formatted with `formatCents`. An
attention `Alert`; nothing is disabled.

### Read-only order (task owner, 2026-12-03)

When the order status is not `DRAFT`, the editor renders the items table
without fields or remove buttons, no product search, no cancellation, and the
notice "Só o rascunho pode ser editado". The send area still renders, because
S2-07 decides what it shows for each status.

### Cancelling (task owner, 2026-12-03)

`cancel-draft.tsx` opens a confirmation with a required reason field ("Motivo do
cancelamento"); an empty reason shows "Informe o motivo do cancelamento".
After `200`, the page (in `src/app`, through an `onCancelled` callback) shows
the toast "Rascunho cancelado." and navigates with `replace` to
`/clientes/<code>`.

### Items table on a phone

The S2-01 `DataTable`, with secondary columns below 1024 px as in S2-05: the
product column keeps the code and description, the quantity with its unit, the
subtotal, and removal; the unit price goes under the description on small
screens. Measured in the e2e at 390 px, as S2-05.

The S2-01 `Button` wraps its label anywhere, so at 390 px the narrow removal
column broke "Remover" inside the word (found in the pull request screenshots,
task owner, 2026-12-04). The items table keeps the label on one line; the S2-01
`Button` does not change.

### Routes

`route-access.ts`: `/pedidos/novo` becomes ready (S2-02 already puts it in the
menu as "Novo pedido") and `/pedidos/:id/editar` is added, both for
`SELLER` and `SALES_MANAGER`. The S2-02 entry `/pedidos/:id` stays not ready
(S2-09). This is the last implementation task, as the card asks.

## Risks / Trade-offs

- [Two tabs editing the same draft] → the API's version check; the screen
  reloads on `version_conflict`.
- [Effects run twice in development] → the ref guard and a StrictMode test.
- [A seller typing a quantity, then leaving the page before blur] → the
  unsaved value is lost; every committed change is already saved by the API.
- [#9 and S2-05 not merged] → this branch sits on S2-05; after they merge it is
  rebased on `develop`, as S2-05 did.
- [Fixed strip covering content or causing horizontal scroll] → bottom padding
  and the 390 px e2e checks.
