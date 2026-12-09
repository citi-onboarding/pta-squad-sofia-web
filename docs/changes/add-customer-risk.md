---
change_id: add-customer-risk
date: 2026-12-08
status: in-progress
owners: [lfernascimento]
tags: [web, customers, churn, sprint-3]
related_adrs: []
openspec_change: openspec/changes/add-customer-risk/
---

# Customers at risk on the Web (S3-07)

## Objective

Show sellers and managers which customers may stop buying, with the main
reason, so the contact happens before the 60-day rule.

## Change made

- Feature `src/features/customer-risk/`: Zod schemas of the API change
  `add-customer-risk`, the list and contact calls, the query, the card, and the
  filters.
- Page `src/app/routes/customers-at-risk-page.tsx` at `/clientes-em-risco`, in
  the route map for `SELLER` and `SALES_MANAGER`, in the sidebar before
  "Triagem".
- Menu items can say `tab: false`. The phone tab bar keeps four tabs with
  one-line labels, and the account menu offers those items above "Sair".
- The list comes once and is filtered in the portal. The filters live in the
  address: `vendedor`, `segmento`, and `contato=pendente`.
- The customer profile reads the optional `risk` field and shows the band and
  the reasons in its own section.

## Resulting behavior

- Each card shows the name, code, seller, segment, band, main reason, last
  purchase, revenue of 12 months, and the last contact with who made it.
- A customer in high risk for more than 5 business days without contact shows
  "Risco alto sem contato há mais de 5 dias úteis".
- The seller and the manager record a contact from the card; the list is
  asked again and shows the new last contact. The seller sees no portfolio
  filter.
- On the phone the tab bar keeps its four tabs; "Clientes em risco" is in the
  account menu.
- Without a calculated run the screen says so. A failure shows "Tentar de
  novo". Filters with no match show their own message.
- The profile shows "Risco de parar de comprar" only when the API sends a risk.

## Impact

- Depends on the API routes `GET /api/v1/risk/customers`,
  `POST /api/v1/risk/customers/{code}/contacts`, and the `risk` field of the
  customer profile. The API applies the portfolio and the roles.
- Painel and Contratos (S3-04) can use `tab: false` the same way.
- No new dependency, environment value, or shared component change.

## Validations executed

Filled in at Consolidation with the real output.

## Related artifacts

- [Proposal](../../openspec/changes/add-customer-risk/proposal.md)
- [Spec](../../openspec/changes/add-customer-risk/specs/customer-risk/spec.md)
- [Design](../../openspec/changes/add-customer-risk/design.md)
- [Tasks](../../openspec/changes/add-customer-risk/tasks.md)
- ADR: not applicable.

## Usage

Sign in as a seller or a manager and open "Clientes em risco" in the sidebar, or in the account menu on the phone.

## Implementation notes

- The list is not paged; the weekly capacity keeps it small.
- The band badge lives in `src/shared/ui/risk-band-badge.tsx`, next to the order
  status badge, because both features show it and features do not import each
  other.
