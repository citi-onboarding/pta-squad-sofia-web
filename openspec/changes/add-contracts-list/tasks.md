## 1. SDD

- [x] 1.1 Read the S3-03 card, the API change `add-contract-deadlines` and its `contractListItemSchema`, `DESIGN.md`, `route-access.ts`, the provisional page and the `my-orders` feature
- [x] 1.2 Measure the five-tab bar from 320 to 430 px and record the choice in design.md
- [x] 1.3 Write proposal, spec, design and tasks; `openspec validate add-contracts-list --strict`

## 2. API call (Red → Green)

- [x] 2.1 Red: the developer writes tests for `listContracts` (path, parsed answer, answer outside the contract) and for the query options (stable key, no silent retry), run and failing
- [x] 2.2 Green: `src/features/contracts/types/contract.ts`, `api/list-contracts.ts`, `queries/contracts-queries.ts`

## 3. Situation badge (Red → Green)

- [x] 3.1 Measure the `StatusBadge` markup for the 11 order statuses and an unknown one before the change
- [x] 3.2 Red: tests for the opt-in `display` of `StatusBadge` (label, tone, nothing reported) and for the situation badge (five tones, "Novo período", unknown code reported once)
- [x] 3.3 Green: `display` in `StatusBadge`; `components/situation-badge.tsx`; measure the markup again and compare

## 4. Table and amendments (Red → Green)

- [x] 4.1 Red: tests for `contracts-table.tsx` (columns, order, code when there is no name, narrow line, "1 aditivo"/"N aditivos" with the contract in its name, nothing without amendments, no create or edit control)
- [x] 4.2 Green: `components/contracts-table.tsx`
- [x] 4.3 Red: tests for `amendments-detail.tsx` (title, customer, "1º"/"2º", dates and "—", Esc and "Fechar", focus back)
- [x] 4.4 Green: `components/amendments-detail.tsx`

## 5. Page, states and access (Red → Green)

- [x] 5.1 Red: page tests with MSW (list, loading, empty, error and retry, answer outside the contract, panel from the list)
- [x] 5.2 Green: `src/app/routes/contracts-page.tsx` replacing the provisional page in `router.tsx`
- [x] 5.3 Red: route-access and layout tests ("Contratos" only for the manager, before "Triagem"; five tabs content-sized with `tab-compact`; four tabs unchanged)
- [x] 5.4 Green: menu entry, icon, `tab-compact` token in `DESIGN.md` and `globals.css`, five-tab classes in the layout

## 6. End to end (Red → Green)

- [x] 6.1 Red: `e2e/contracts.spec.ts` with the simulated API (six contracts, badges, amendments panel by keyboard, empty, error and retry, seller/finance/admin without access and without calls, signed out, axe, 320–430 px with and without phone emulation)
- [x] 6.2 Green: whatever the e2e shows missing (none for the contracts spec, which passed on the first run with breakage proofs; the login spec menu of today gains "Contratos" for the manager)

## 7. Refactor

- [x] 7.1 Remove duplication and dead code with every test green; update `DESIGN.md` with the contract situations table

## 8. Consolidation

- [x] 8.1 Map every card scenario to a test (Phase 3) and close any gap with Red → Green
- [x] 8.2 Run `pnpm format:check`, `pnpm verify` (typecheck, lint, tests, `openspec validate --strict`, skills), `pnpm test:coverage`, `pnpm build` and `pnpm test:e2e` in a clean clone without `.env`, also in the official Playwright Linux image
- [ ] 8.3 Write `docs/changes/add-contracts-list.md` from the template and evaluate the ADR
- [ ] 8.4 Prepare the pull request text with `[task:S3-03]`
