## 1. SDD

- [x] 1.1 Write the proposal, design, and the deltas for `app-shell`, `customer-risk`, and `api-connectivity`
- [x] 1.2 Fix the texts shared by the three sessions (design.md - Fixed texts)
- [x] 1.3 Run `pnpm spec:validate` (`openspec validate --strict`)

## 2. Red

- [ ] 2.1 Write the unit tests of the seller's section from the `customer-risk` scenarios (only high, at most 5, reason, highlight, "Ver todos", empty, not calculated, error and retry), with MSW for the API
- [ ] 2.2 Write the router tests of the home per role from the `app-shell` scenarios (seller, manager, finance redirect, administrator, no API status)
- [x] 2.3 Write the e2e `e2e/role-home.spec.ts` (each role's home, the seller's states, axe, 390 px) and replace "Portal de pedidos" and "API online" in `e2e/login.spec.ts`, `e2e/blocked-orders.spec.ts`, and `e2e/real-api.spec.ts`
- [x] 2.4 Run the e2e and record that they fail for the expected reason (the home still says "Portal de pedidos")

## 3. Green

- [ ] 3.1 Add the seller's high-risk section to the `customer-risk` feature
- [ ] 3.2 Compose the home per role in `src/app` and redirect finance to `/aprovacoes`
- [ ] 3.3 Remove the API status from the home
- [ ] 3.4 Run the unit tests and the e2e until green

## 4. Refactor

- [ ] 4.1 Remove code left unused by the removal of the API status from the home, keeping the tests green

## 5. Consolidation

- [ ] 5.1 Run `pnpm format:check`, `pnpm verify` (typecheck, lint, tests), `pnpm test:coverage`, `pnpm build`, and `pnpm test:e2e`
- [ ] 5.2 Run `pnpm spec:validate`
- [x] 5.3 Write `docs/changes/add-role-home.md` and its index line; decide on an ADR
- [ ] 5.4 Update the change document with the final validations after the merge of the three parts
