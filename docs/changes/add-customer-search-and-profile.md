---
change_id: add-customer-search-and-profile
date: 2026-12-02
status: in-progress
owners: []
tags: [web, customers, credit, sprint-2]
related_adrs: [ADR-0007]
openspec_change: openspec/changes/add-customer-search-and-profile/
---

# Customer search and profile screens (S2-05)

## Objective

Let sellers, sales managers, and finance find a customer and read the profile
with the available credit from the API, and start an order only for an active
customer (US-004, RN-01, RN-02).

## Change made

- `customers` feature: calls, Zod schemas, and queries for the two API
  operations; the search with the Base UI combobox (one request per 300 ms
  pause, from 2 characters); the profile with the header, the status as a word
  and a color, the color field, the credit breakdown, overdue receivables, the
  last sync badge, and "Novo pedido".
- Shared formatters: `formatCents` (`src/shared/lib/money.ts`) and
  `formatCalendarDate` (`src/shared/lib/datetime.ts`).
- **PM decision, 2026-12-02 (Sofia): credit breakdown.** "Não pagos" shows the
  unpaid amount from `getAvailableCredit` (for example, R$ 15.000,00). Right
  below it, "dos quais vencido" shows the sum of the unpaid receivables already
  past due (for example, R$ 3.000,00), as information only, indented under
  "Não pagos". The available credit does not change; it keeps coming from
  `getAvailableCredit`. The screen reads both amounts from the API and never
  adds, subtracts, or splits them.
- **PM decision, 2026-12-02 (Sofia): spreadsheet receivables.** Each
  receivable appears once. An overdue receivable, from the ERP or the
  spreadsheet, is in "Títulos vencidos" with the source "ERP" or "planilha".
  The other spreadsheet receivables are in "Títulos antigos", with the
  "fonte: planilha" tag on each row and the sentence "fonte: planilha,
  exportada em 06/11/2026" (date from `SPREADSHEET_RECEIVABLES_EXPORTED_ON`).
  When "Títulos antigos" would be empty, the section does not appear (card);
  if an overdue receivable came from the spreadsheet, the sentence goes with
  "Títulos vencidos". Without any spreadsheet receivable, the sentence does not
  appear. Without an export date, the sentence is "fonte: planilha · data da
  exportação a confirmar" (card).
- **Difference from the card:** a negative available credit keeps the navy
  color field and shows a red "Acima do limite" tag below it, because red text
  on navy fails WCAG AA contrast.

## Resulting behavior

- The search suggests customers while typing, navigates with the keyboard, and
  explains an empty result by role or a failure with "Tentar de novo".
- The profile shows the limit, "Não pagos", "dos quais vencido", sent orders
  without a receivable, approved or sending orders, and the available credit.
- "Novo pedido" is enabled for an active customer, disabled with the reason
  for any other status, and absent for finance; a `404` shows "Cliente não
  encontrado" with a link back to the search.
- "Títulos antigos" lists the spreadsheet receivables that are not overdue,
  with status words; overdue receivables show their source.
- Pending S2-02 (#9): the routes in `route-access.ts` and the end-to-end tests.

## Impact

- Consumes the API change `add-customer-search-and-profile`, including
  `overdueReceivablesCents`.
- No change to shared components; two shared formatters added.

## Validations executed

Filled in at consolidation with the final gate output. Results so far are in
the pull request evidence.

## Related artifacts

- [Proposal](../../openspec/changes/add-customer-search-and-profile/proposal.md)
- [Spec](../../openspec/changes/add-customer-search-and-profile/specs/customers/spec.md)
- [Design](../../openspec/changes/add-customer-search-and-profile/design.md)
- [Tasks](../../openspec/changes/add-customer-search-and-profile/tasks.md)
- [ADR-0007](../adr/0007-design-system.md)

## Usage

Not applicable until S2-02 (#9) merges and the pages are mounted at
`/clientes` and `/clientes/:code`.

## Implementation notes

- The role reaches the feature as a prop and navigation leaves through
  callbacks, because a feature does not import the auth feature.
- The search tests keep the fake clock moving (`shouldAdvanceTime`), because
  Testing Library only advances its own `setTimeout(0)` under Jest.
