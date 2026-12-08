## 1. SDD

- [x] 1.1 Write the proposal, design, and `finance-approval` spec; validate strictly.

## 2. Red and Green

- [x] 2.1 API calls and schemas: paths, bodies, answers, and errors.
- [x] 2.2 Forward form, cancel button, and approval notice.
- [x] 2.3 Queue with deadline, overdue, excess, and return reason.
- [x] 2.4 Approve and refuse dialogs, with the toast of the send result.
- [x] 2.5 `/aprovacoes` page and route map; menu only for finance.

## 3. Close

- [x] 3.1 E2E with axe for `/aprovacoes`, the dialogs, and the menu.
- [x] 3.2 `pnpm format:check`, `pnpm verify`, `pnpm test:coverage`, and `pnpm build`.
- [ ] 3.3 Put the components in the order page: see section 4, which replaces this task now that S2-06 and S2-07 are in `develop`.

## 4. Follow the API contract and wire the order page

- [ ] 4.1 Red: tests for the queue as a plain list without `forwardedAt`, and for the approve answer as the S2-07 send result (statuses `SENT_TO_ERP`, `SEND_ERROR`, `REJECTED_BY_ERP`, `AWAITING_FINANCE`, `CREDIT_BLOCKED`).
- [ ] 4.2 Green: update the schemas, the calls, and the approve toast. Handle the unconfirmed approval (server error) by reloading the queue.
- [ ] 4.3 Red: tests for the order page: the actions for a blocked order, the notice for an order awaiting finance, the refusal and the cancel action, and the reload after a forward.
- [ ] 4.4 Green: declare `approval` in the order schema of the `orders` feature, pass the actions in `blockedActions`, and render the notice in the order page.
- [ ] 4.5 Red: tests for "Abrir pedido" in the order detail panel, shown only for `CREDIT_BLOCKED`, `SEND_ERROR`, and `REFUSED`.
- [ ] 4.6 Green: add the link to the detail panel.
- [ ] 4.7 Refactor, then update the end-to-end specs with the new contract, the order page, and the link.
- [ ] 4.8 `pnpm format:check`, `pnpm verify`, `pnpm test:coverage`, `pnpm build`, and the change summary in `docs/changes/add-finance-approval.md`.
