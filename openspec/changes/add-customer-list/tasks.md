## 1. SDD

- [x] 1.1 Read the prototype `scrClientes`, the screen capture, the customers feature and the API contract
- [x] 1.2 Write proposal, spec, design and tasks; `pnpm spec:validate`

## 2. API call and query (Red → Green)

- [ ] 2.1 Red: tests for `listCustomers` (no `q`, parsed `{ items, total }`, answer without `total` rejected) and the query options (stable key, no silent retry)
- [ ] 2.2 Green: `customerListSchema`, `api/list-customers.ts`, `customerListQueryOptions`

## 3. List component and page (Red → Green)

- [ ] 3.1 Red: `CustomerList` tests (subtitle by role, singular, "Mostrando X de N", row content, situation only when not ATIVO, states, retry) and page tests (list on open, search hides it, clearing brings it back)
- [ ] 3.2 Green: `components/customer-list.tsx`; `customers-page.tsx`
- [ ] 3.3 Refactor, after the user's confirmation

## 4. End to end and close

- [ ] 4.1 Update the simulated API and `e2e/customers.spec.ts` (list on open, axe, 390 px)
- [ ] 4.2 `docs/changes/add-customer-list.md` and the index; gates
