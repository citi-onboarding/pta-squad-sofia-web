## ADDED Requirements

### Requirement: Customers in high risk on the seller's home

The seller's home SHALL have a section titled "Clientes em risco" with the
customers of the latest weekly run that are in `HIGH` risk. It SHALL list only
`HIGH` customers, never `MEDIUM`, at most 5, in the priority order the API
sends (the highest risk first). Each customer SHALL show its name, a "Risco alto"
badge, its main reason, the last purchase ("Última compra DD/MM/AAAA", or "Sem
compra registrada" when there is none), the revenue of the last 12 months ("12
meses R$ X"), and, when known, since when it is in high risk ("Em risco alto
desde DD/MM/AAAA"). Each customer SHALL be one single link to its profile at
`/clientes/:code`, with no other link inside it and a visible focus. A customer that needs contact (in high risk without contact for more
than 5 business days, RN-28) SHALL be highlighted with the sentence "Risco alto
sem contato há mais de 5 dias úteis" and a red stripe on the side of its card.
The section SHALL offer a "Ver todos" link
to `/clientes-em-risco`. The API keeps the seller to their own portfolio; the
section SHALL NOT show any customer the API did not send. The section SHALL be
shown to the seller only.

#### Scenario: Only high, at most five, with the reason

- **WHEN** the API sends 7 customers in `HIGH` and 1 in `MEDIUM` for the seller
- **THEN** the section lists the first 5 `HIGH` customers in the order sent, each with its main reason, and no `MEDIUM` customer

#### Scenario: Highlight without contact

- **WHEN** a listed customer needs contact
- **THEN** that customer says "Risco alto sem contato há mais de 5 dias úteis" and the others do not

#### Scenario: Customer context

- **WHEN** a listed customer has a last purchase on 2026-10-14, R$ 120.000,00 in 12 months, and is in high risk since 2026-11-01
- **THEN** it shows "Última compra 14/10/2026", "12 meses R$ 120.000,00", "Em risco alto desde 01/11/2026", and the badge "Risco alto"

#### Scenario: Context without a purchase or a start date

- **WHEN** a listed customer has no last purchase and no date of entry in high risk
- **THEN** it shows "Sem compra registrada" and no "Em risco alto desde"

#### Scenario: The card opens the profile

- **WHEN** the seller chooses a listed customer, by pointer or by keyboard
- **THEN** the profile `/clientes/:code` of that customer opens; the customer is one single link, with no link inside it, and its focus is visible

#### Scenario: Badge above the name on the phone

- **WHEN** the seller's home is open at 390 px wide
- **THEN** each customer's "Risco alto" badge sits above its name

#### Scenario: See all

- **WHEN** the seller chooses "Ver todos"
- **THEN** `/clientes-em-risco` opens

#### Scenario: No customer in high risk

- **WHEN** the run is calculated and the seller's portfolio has no customer in `HIGH`
- **THEN** the section says "Nenhum cliente da sua carteira em risco alto."

#### Scenario: Not calculated yet

- **WHEN** the API answers without a calculated run
- **THEN** the section says "O risco ainda não foi calculado."

#### Scenario: Failure and retry

- **WHEN** the API fails or answers outside the contract
- **THEN** the section shows an error with "Tentar de novo", and choosing it asks the API again and shows the list when it answers

#### Scenario: Other roles

- **WHEN** a sales manager, finance, or administrator opens their home
- **THEN** no "Clientes em risco" section is shown and the home does not ask the API for customers at risk

#### Scenario: On the phone

- **WHEN** the seller's home is open at 390 px wide
- **THEN** the section fits without horizontal scroll and the page has no automatically detectable accessibility violations
