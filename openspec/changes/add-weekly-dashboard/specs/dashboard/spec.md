## ADDED Requirements

### Requirement: Weekly dashboard

The `/painel` screen SHALL show the week's invoiced sales as the main number,
the change against the previous week in reais and percent, the portal orders
with their own label, sales by seller and by state with values on the right,
the week shown, and the last sync time. The percent SHALL show "—" when the
API sends `null`.

#### Scenario: Week with sales

- **WHEN** the API returns 150000 cents, a previous week of 100000 cents, and
  a change of 50 percent
- **THEN** the screen shows "R$ 1.500,00", "+R$ 500,00", and "+50,0%"

#### Scenario: Previous week without sales

- **WHEN** the API returns `changePercent: null`
- **THEN** the percent shows "—"

#### Scenario: Portal orders and splits

- **WHEN** the API returns 3 portal orders and sales by seller and state
- **THEN** the screen shows "Pedidos pelo portal" with 3, and one row per
  seller and per state with its value

#### Scenario: Another week

- **WHEN** the manager presses "Semana anterior"
- **THEN** the screen asks the API for the previous week and shows its numbers

#### Scenario: Last sync

- **WHEN** the last sync was 2026-12-08T10:00:00Z
- **THEN** the screen shows "Atualizado em 08/12/2026, 07:00"

### Requirement: Overdue customers

The `/painel/atraso` screen SHALL list overdue customers in the API order with
the overdue amount, the largest delay, and the seller, filter by seller, and
show the overdue titles of the chosen customer.

#### Scenario: List and filter

- **WHEN** the manager picks seller V02 in the filter
- **THEN** the screen asks the API for that seller and lists only its customers

#### Scenario: Open a customer

- **WHEN** the manager chooses a customer
- **THEN** the screen shows that customer's overdue titles with due date,
  amount, and days overdue

### Requirement: Sales manager only

`/painel` and `/painel/atraso` SHALL open only for `SALES_MANAGER` and appear
in that role's menu.

#### Scenario: Other roles

- **WHEN** a seller or finance user opens `/painel`
- **THEN** they see the no-access screen
