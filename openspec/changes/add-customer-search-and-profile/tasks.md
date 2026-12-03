## 1. SDD

- [x] 1.1 Write the proposal, the `customers` delta spec, and the design
- [x] 1.2 Record the PM's answer on the credit lines (2026-12-02)
- [x] 1.3 Record the PM's answer on the spreadsheet receivables (2026-12-02)

## 2. Formatters

- [x] 2.1 Red: developer writes the tests for `formatCents` and `formatCalendarDate`; run them and confirm they fail
- [x] 2.2 Green: add `src/shared/lib/money.ts` and `formatCalendarDate` in `datetime.ts`
- [x] 2.3 Refactor if needed

## 3. Calls and queries

- [x] 3.1 Red: developer writes the tests for `searchCustomers` and `getCustomer` with MSW (path, query parameter, schema, errors); run them and confirm they fail
- [x] 3.2 Green: add `api/search-customers.ts`, `api/get-customer.ts`, the response schemas, and the queries with keys `["customers", "search", q]` and `["customers", code]`
- [x] 3.3 Refactor if needed

## 4. Search

- [x] 4.1 Red: developer writes the search tests with fake timers: suggestions after 300 ms, nothing under 2 characters, one request per pause, keyboard selection, Escape, empty messages by role, failure and retry, and the badge; run them and confirm they fail
- [x] 4.2 Green: add `components/customer-search.tsx` with the Base UI combobox
- [ ] 4.3 Refactor if needed

## 5. Profile

- [x] 5.1 Red: developer writes the profile tests: header and status, seller without a name, available credit and the negative case, overdue receivables and the empty case, "Novo pedido" for active, blocked, inactive, and finance, `404`, and the badge; run them and confirm they fail
- [x] 5.2 Green: add `components/customer-profile.tsx`, `components/customer-status.tsx`, `components/credit-summary.tsx`, and `components/overdue-receivables.tsx`
- [ ] 5.3 Refactor if needed

## 6. Awaiting the PM

- [x] 6.1 Credit breakdown lines (decided 2026-12-02): Red, Green, Refactor, and the decision in `docs/changes/add-customer-search-and-profile.md`
- [x] 6.2 Spreadsheet receivables (decided 2026-12-02): source "planilha" in the overdue list, the "Títulos antigos" section, and the source sentence rules; Red, Green, Refactor, and the decision in `docs/changes/add-customer-search-and-profile.md`

## 7. Routes and end-to-end (after S2-02 merges)

- [x] 7.1 Add the pages in `src/app/routes`, mark `/clientes` and `/clientes/:code` ready in `route-access.ts`, and navigate to `/clientes/<code>` and `/pedidos/novo?cliente=<code>`
- [x] 7.2 Write `e2e/customers.spec.ts`: axe on both screens, keyboard-only search, and no horizontal scroll at 390 px
- [x] 7.3 Move `useDebouncedValue` to `src/shared/lib` with its tests
- [x] 7.4 Close the suggestion list on Tab (found by the end-to-end axe check)
- [x] 7.5 Profile layout from the prototype (task owner, 2026-12-04): back link, header with the status (dot and word) and summary line, error notice by status and role, badge with the credit, "disponível de", usage meter, one-sentence empty overdue state, "Dados do ERP" side panel, tab title; Red, Green, e2e
- [x] 7.6 Keep the customer search in memory while the session lasts (task owner, 2026-12-04): back with the search, reload starts empty, signing out erases it; Red, Green, e2e
- [x] 7.7 Receivable tables fit at 390 px (task owner, 2026-12-04): secondary columns below 1024 px, the due date under the number in both tables and the overdue source as a tag under it; Red, Green, e2e

## 8. Consolidation

- [x] 8.1 Run `pnpm format:check`, `pnpm verify`, `pnpm test:coverage`, `pnpm build`, and `pnpm test:e2e`
- [x] 8.2 Run `openspec validate add-customer-search-and-profile --strict`
- [x] 8.3 Write `docs/changes/add-customer-search-and-profile.md` and evaluate an ADR
- [ ] 8.4 Record in the pull request the negative credit difference from the card
