## ADDED Requirements

### Requirement: The administrator has "Início" and two tabs

The menu of the administrator SHALL start with "Início", followed by "Carga do
histórico" and "Sincronização com o ERP". On a phone the three SHALL be tabs,
labeled "Início", "Carga", and "ERP". "Início" SHALL NOT be added to the menu of
any other role, and their tabs SHALL NOT change.

#### Scenario: Sidebar

- **WHEN** the administrator is signed in on a wide screen
- **THEN** the menu reads "Início", "Carga do histórico", "Sincronização com o ERP"

#### Scenario: Phone

- **WHEN** the administrator is signed in on a phone
- **THEN** the tabs read "Início", "Carga", "ERP" and the account menu offers only "Sair"

#### Scenario: Current page

- **WHEN** a page other than the home is open
- **THEN** "Início" is not marked as the current page

### Requirement: The logo leads home

The DistriLux logo of the layout SHALL be a link to the home for every role.

#### Scenario: From another page

- **WHEN** a signed-in person chooses the logo
- **THEN** the home of their role opens
