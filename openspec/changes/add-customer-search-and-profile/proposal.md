## Why

DistriLux sellers do not know, when selling, whether a customer may still buy,
and goods have shipped to customers above their limit. Task S2-05 (US-004)
gives sellers, sales managers, and finance a customer search and a customer
profile that shows the available credit computed by the API (RN-01) and only
lets an active customer start a new order (RN-02). The API side is the
`add-customer-search-and-profile` change in the API repository.

## What Changes

- Add the `customers` feature with the calls to `GET /api/v1/customers?q=` and
  `GET /api/v1/customers/:code`, their Zod response schemas, and their queries.
- Search screen: suggestions while typing, from 2 characters and 300 ms after
  the last key, with one request per pause, keyboard navigation, an empty
  message that depends on the role, an error notice with "Tentar de novo", and
  the "Atualizado em" badge.
- Profile screen: customer header with the status as a word and a color, the
  available credit in the color field, overdue receivables with days overdue,
  the "Atualizado em" badge, and the "Novo pedido" button: enabled for an
  active customer, disabled with the reason for a blocked or inactive one, and
  absent for finance. A `404` shows "Cliente não encontrado" with a link back.
- A negative available credit keeps the navy color field, shows the minus
  sign, and adds a red "Acima do limite" tag below the field. **Difference from
  the card**, which asks for red text: red on navy fails WCAG AA contrast.
- Add shared formatters: integer cents to reais, and `YYYY-MM-DD` to
  `dd/mm/aaaa`.

**In scope:** `src/features/customers`, `src/shared/lib/money.ts`, and
`src/shared/lib/datetime.ts`, tested with MSW.

**Out of scope until S2-02 (#9) merges:** the pages under `src/app/routes`,
marking `/clientes` and `/clientes/:code` ready in `route-access.ts`, the menu
item, and the end-to-end tests (390 px and axe); they are the last tasks.
**Decided by the PM on 2026-12-02:** the credit breakdown lines ("Não pagos"
with "dos quais vencido" below it, as information) and the spreadsheet
receivables (each receivable once: overdue ones with their source, the others
in "Títulos antigos" with the source sentence). **Out of the task:** building the order (S2-06), the
customer's order list (S2-09), the credit calculation (API), and the mobile app.

## Capabilities

### New Capabilities

- `customers`: finding a customer and reading the customer profile, with the
  available credit, overdue receivables, and whether a new order may start.

### Modified Capabilities

None.

## Impact

- Business. The screen shows the available credit exactly as the API returns
  it and never computes it. A wrong rule here would let a blocked customer, or
  a finance user, reach a new order.
- Security. Portfolio filtering is the API's job; the screen only changes the
  empty message by role. No secret, token, or personal data is logged. The role
  reaches the feature as a value from the app layer, never from another
  feature.
- API contract. Consumes the two new API operations; the profile schema
  ignores fields it does not show.
- Documentation. `docs/changes/add-customer-search-and-profile.md` and an ADR
  evaluation at consolidation.
