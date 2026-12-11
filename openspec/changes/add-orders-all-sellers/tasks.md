## 1. SDD

- [x] 1.1 Write the proposal, design, and the `orders` spec from US-010, PRD
      4.2, RN-08, and the S3-15 card decisions
- [x] 1.2 Validate with `pnpm spec:validate`

## 2. Red

- [ ] 2.1 Write the route map and menu tests: finance opens `/pedidos` and
      `/pedidos/:id` but not `/pedidos/novo` nor `/pedidos/:id/editar`;
      "Pedidos" for the manager and finance; admin without orders
- [ ] 2.2 Write the page tests: the manager and finance ask for every seller,
      the seller does not; the seller and period filters live in the address
- [ ] 2.3 Write the edit page test: another seller's order is not offered in
      the editor
- [ ] 2.4 Run the tests and see them fail

## 3. Green

- [ ] 3.1 Open the orders list and detail to finance and label the menu by role
- [ ] 3.2 Pass the role and the user to the orders feature and keep the new
      filters in the address
- [ ] 3.3 Show the editor only for one's own order
- [ ] 3.4 Merge the `my-orders` and `orders` feature part of the card

## 4. Refactor

- [ ] 4.1 Tidy the page and the route map with the tests green

## 5. Consolidation

- [ ] 5.1 Write the e2e: the seller with only their orders; the manager and
      finance on "Todos os vendedores" with the column and both filters;
      another seller's detail without actions; finance with "Pedidos"; admin
      without access; axe; 390 px without sideways scrolling
- [ ] 5.2 Run `pnpm format:check`, `pnpm verify`, `pnpm test:coverage`,
      `pnpm build`, and `pnpm test:e2e`
- [ ] 5.3 Write `docs/changes/add-orders-all-sellers.md` and its index line
