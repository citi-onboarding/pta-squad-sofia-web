## 1. SDD

- [x] 1.1 Write the proposal, the `orders` spec, the design, and the tasks, with the card scenarios and the task owner's screen decisions (2026-12-03)

## 2. Calls and queries

- [x] 2.1 Red: developer writes the MSW tests for create, get, add, change, remove (with `?expectedVersion=`), cancel, and product search: paths, bodies without a price, Zod schemas, and the code → message map; run them and confirm they fail
- [x] 2.2 Green: add `types/order.ts`, the `api/` calls, `api/order-errors.ts`, and the queries with keys `["orders", id]` and `["products", "search", q]`
- [x] 2.3 Refactor if needed

## 3. Product search

- [x] 3.1 Red: developer writes the product search tests with fake timers: suggestions with code, description, unit, and price after 300 ms, nothing under 2 characters, one request per pause, keyboard choice, Escape and Tab, failure, and the badge; run them and confirm they fail
- [x] 3.2 Green: add `components/product-search.tsx` with the Base UI combobox
- [x] 3.3 Refactor if needed (none needed)

## 4. Items table and summary

- [x] 4.1 Red: developer writes the editor tests: include with quantity and unit, subtotal, quantity rule, repeated product, change and remove with the version, every error code message, reload on conflict, `item_not_found`, and `not_draft`, no price sent, read-only order, limit notice rules (including empty and negative), summary and strip, send area slot, and no orange button; run them and confirm they fail
- [x] 4.2 Green: add `order-items-table.tsx`, `order-summary.tsx`, and `order-editor.tsx`
- [x] 4.3 Red: developer writes the cancellation tests: reason required, request with the reason, `onCancelled` with the customer code; run them and confirm they fail
- [x] 4.4 Green: add `cancel-draft.tsx`
- [x] 4.5 Refactor if needed (none needed)

## 5. Pages and routes

- [x] 5.0 Red, Green: optional `title` of the S2-05 `CustomerSearch` (default "Clientes"), with its own test

- [x] 5.1 Red: developer writes the page tests: create once under StrictMode, replace to `/pedidos/<id>/editar`, "Para qual cliente?" without a customer and the replace after choosing, creation errors with the customer choice, "Pedido não encontrado", the send area, cancellation to `/clientes/<code>` with the toast, and the route map and menu for each role; run them and confirm they fail
- [x] 5.2 Green: add `new-order-page.tsx` and `order-edit-page.tsx`, the router screens, and, last, the `route-access.ts` entries; update the S2-02 tests that treat `/pedidos/novo` as not available
- [x] 5.3 Refactor if needed (none needed)

## 6. End to end

- [x] 6.1 Red: developer writes `e2e/new-order.spec.ts` with a simulated API: new order and reload, "Para qual cliente?", search and keyboard, 10 items, limit notice, conflict, cancellation, read-only, finance, 390 px (no horizontal scroll, tables fit, strip visible), and axe; run it and confirm it fails
- [x] 6.2 Green: make it pass
- [x] 6.3 Manual timed script of 10 items (under 3 minutes), recorded in the pull request: 02:20 with the real API (task owner, 2026-12-03)
- [x] 6.4 Red: the failure message stays in view and has "Fechar" (editor test), and the e2e conflict scrolls down to the items with 10 lines, on a phone and on a wide screen; run them and confirm they fail
- [x] 6.5 Green: make the failure message sticky with "Fechar"
- [ ] 6.6 Red: at 390 px, "Remover" stays on one line in each item and the table still fits (e2e); run it and confirm it fails
- [ ] 6.7 Green: keep the label of "Remover" on one line in the items table

## 7. Consolidation

- [x] 7.1 Run `pnpm format:check`, `pnpm verify` (includes typecheck), `pnpm test:coverage`, `pnpm build`, and `pnpm test:e2e`
- [x] 7.2 Run `openspec validate add-order-draft --strict`
- [x] 7.3 Write `docs/changes/add-order-draft.md` and evaluate an ADR
