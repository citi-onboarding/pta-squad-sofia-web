## 1. SDD

- [x] 1.1 Write the proposal, design, and `triage` spec delta; validate strictly.

## 2. Red and Green

- [x] 2.1 API calls: paths, the proposal schema, the extraction, the confirmation, and each failure code.
- [x] 2.2 `OrderReview`: reading, failure and retry, ready proposal, review reasons, price alert, plain text, decisions, locked button, another portfolio, confirmation, already confirmed, refusals.
- [x] 2.3 `TriageResult` renders the order review slot only for an order with a known customer in the portfolio.

## 3. Close

- [x] 3.1 Wire `OrderReview` into `/triagem` with the product search and the navigation; e2e with the simulated API.
- [ ] 3.2 `pnpm verify`, `pnpm format:check`, change summary, review and PR.
