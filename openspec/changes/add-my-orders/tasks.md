## 1. SDD

- [x] 1.1 Confirm the base (`feat/s2-06-montar-pedido`), the S2-09 API contract (pushed on `feat/s2-09-meus-pedidos` of the API), the S2-01 pieces, `route-access.ts`, and the prototype screens (read only)
- [x] 1.2 Write the proposal, the `my-orders` spec, the design, and the tasks, with the card scenarios and the task owner's decisions (2026-12-04)

## 2. List and filters

- [x] 2.1 Red: developer writes the MSW tests for the list call (path, `customer`, repeated `status`, `page`, Zod), the Recife date formatting, and the list query key with every filter and the page; then the screen tests: "Lista", "Continuar" (no panel), "Vazio", "Erro na lista", "Filtros" (address and no rows of the previous filter), "Cliente" (pause and 2 characters), "Paginação", "Filtros no endereço", the empty state with a filter set, the badge, and the route map for each role; run them and confirm they fail
- [x] 2.2 Green: `datetime.ts` formatting, `types/my-orders.ts`, `api/list-my-orders.ts`, `queries/my-orders-queries.ts`, `components/order-filters.tsx`, `components/orders-table.tsx`, `my-orders-page.tsx`, the router screen, and the `/pedidos` entry made ready
- [x] 2.3 Refactor if needed; break proofs for "Continuar" without the panel and the query key with every filter

## 3. Detail panel

- [x] 3.1 Red: developer writes the MSW test of the detail call and the panel tests: "Detalhe" (items, history with "sistema", receivables, difference text in its three forms), "Sem total do ERP", "Erro no detalhe", "Pedido não encontrado", "Fecha no Esc", close button, "Foco preso", "Endereço" (page opened at `/pedidos/<id>`), and filters kept on open and close; run them and confirm they fail
- [x] 3.2 Green: `api/get-my-order.ts`, the detail query, `components/order-detail-drawer.tsx`, and the `/pedidos/:id` entry made ready
- [x] 3.3 Refactor if needed; break proofs for the panel closing on Escape and trapping the focus

## 4. End to end

- [x] 4.1 Red: developer writes `e2e/my-orders.spec.ts` with a simulated list and detail API: list and badge, "Continuar", filters in the address and on reload, detail by click and Enter, Escape, reload of `/pedidos/<id>`, "Pedido não encontrado", "Só os meus" (sign out and in as another person), finance, empty, 390 px with no horizontal scroll, and axe with the panel closed and open; run it and confirm it fails
- [x] 4.2 Green: make it pass
- [x] 4.3 Refactor if needed; break proof for "Só os meus" (without clearing the cache at sign-out, the e2e fails)

## 5. Phone layout and the panel layer (task owner's test, 2026-12-05)

- [x] 5.1 Update the spec and design: the list below 1024 px, "Painel por cima", "Página livre depois de fechar", "Celular" at 360, 375, and 390 px, and "Atualizado uma vez"
- [x] 5.2 Red: developer writes the `DataTable` slot test, the list cell tests, and the end-to-end tests (columns and cell below and from 1024 px, words and "Continuar" whole, no element scrolling sideways at 360, 375, and 390 px, the panel above the bars, the page free after closing by Escape, "Fechar", the browser's back, and a click outside on a wide screen, no "Blocked aria-hidden" warning, and the badge once); run them and confirm they fail
- [x] 5.3 Green: make them pass
- [x] 5.4 Refactor if needed; break proofs for the panel layer, the name breaking only between words, and the hidden list badge; check the customer profile and the order editor at 360, 375, and 390 px and report any cut name

- [x] 5.5 Red: developer writes the end-to-end test at 360 px with "Eletrometalúrgica Nordestina Ltda" and a total of R$ 150.000,00 (nothing scrolls sideways; "Nordestina" and "Ltda" whole); run it and confirm it fails
- [x] 5.6 Green: the name adds nothing to the column's width below 1024 px and breaks a word only when it alone does not fit
- [x] 5.7 Refactor if needed; break proofs for the name widening the column and for `word-break: break-all`

- [x] 5.8 Red: developer writes the `DataTable` tests (by default the last shown column keeps its space on narrow screens; with `flushEndWhenNarrow` it has none) and the end-to-end test "Outras tabelas como antes" (the customer's títulos table and a read-only order's items table at 360 and 390 px); run them and confirm they fail
- [x] 5.9 Green: the option, turned on only in the "Meus pedidos" list
- [x] 5.10 Refactor if needed; break proofs for the option turned off in the list and for the old behavior; measure the S2-05 and S2-06 tables before (`9fa6d9e`) and after at 360, 390, and 1280 px

## 6. Consolidation

- [x] 6.1 Run `pnpm format:check`, `pnpm verify` (includes typecheck), `pnpm test:coverage`, `pnpm build`, and `pnpm test:e2e` (in a clean worktree without `.env`)
- [x] 6.2 Run `openspec validate add-my-orders --strict`
- [x] 6.3 Update `docs/changes/add-my-orders.md` and evaluate an ADR

## 7. Panel tables with a real margin (CI on Linux, 2026-12-05)

- [ ] 7.1 Reproduce the CI failure ("Celular at 360 px": the panel `362 > 360`) in the official Playwright Docker image, without `.env`
- [ ] 7.2 Red: developer writes the panel test (secondary columns hidden below 760 px, their content under the first column) and the end-to-end check of at least 16 px left by each panel table at 360, 375, and 390 px; run them and confirm they fail, also on Windows
- [ ] 7.3 Green: the panel's tables follow the list's pattern below 760 px
- [ ] 7.4 Refactor if needed; break proof for a hidden column shown again on a phone
- [ ] 7.5 Run the whole end-to-end suite in the Playwright Docker image, the gates in a clean worktree without `.env`, and `openspec validate add-my-orders --strict`; update `docs/changes/add-my-orders.md`
