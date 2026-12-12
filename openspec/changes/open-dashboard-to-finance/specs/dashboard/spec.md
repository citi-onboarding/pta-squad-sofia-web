## RENAMED Requirements

- FROM: `### Requirement: Sales manager only`
- TO: `### Requirement: Sales manager and finance open the dashboard`

## MODIFIED Requirements

### Requirement: Sales manager and finance open the dashboard

`/painel` and `/painel/atraso` SHALL open only for `SALES_MANAGER` and
`FINANCE`, with the same screens for both roles, and appear in the menu of both
roles: in the sidebar, and on the phone in the account menu. `SELLER` and
`ADMIN` SHALL see the no-access screen and SHALL NOT have the items in their
menu.

#### Scenario: Finance opens the dashboard

- **WHEN** a finance user opens `/painel` and `/painel/atraso`
- **THEN** they see the weekly dashboard and the overdue customers with the data
  the API returns

#### Scenario: Manager keeps the dashboard

- **WHEN** a sales manager opens `/painel` and `/painel/atraso`
- **THEN** they see the weekly dashboard and the overdue customers

#### Scenario: Other roles

- **WHEN** a seller or an administrator opens `/painel` or `/painel/atraso`
- **THEN** they see "Você não tem acesso a esta página"

#### Scenario: Menu of each role

- **WHEN** a finance user or a sales manager opens the menu
- **THEN** it offers "Painel" and "Clientes em atraso"
- **WHEN** a seller or an administrator opens the menu
- **THEN** it offers neither
