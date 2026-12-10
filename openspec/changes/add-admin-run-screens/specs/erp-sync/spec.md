## ADDED Requirements

### Requirement: Only the administrator opens the runs

The portal SHALL offer "Sincronização com o ERP" only to the administrator, in
the menu and, on a phone, in the account menu.

#### Scenario: Another role

- **WHEN** a seller, a sales manager, or finance opens the page
- **THEN** the page says they have no access and the runs are not requested

### Requirement: Every run shows its outcome

The page SHALL show the last successful synchronization, the synchronization
runs with start, end, records read and written, and situation, and the job runs
in a second table. A failed run SHALL show its error with "Falhou ·".

#### Scenario: A failed run

- **WHEN** a run failed
- **THEN** its situation reads "Falhou · " followed by the error

#### Scenario: Only failures

- **WHEN** "Só falhas" is turned on
- **THEN** both tables show only failed runs

#### Scenario: Full list

- **WHEN** a list has 50 runs
- **THEN** it says "As 50 mais recentes"

### Requirement: Runs states

The page SHALL show a skeleton while loading, an error with "Tentar novamente"
when reading fails, and an empty message for a list without runs.

#### Scenario: Nothing ran

- **WHEN** both lists are empty
- **THEN** each says that no run was recorded

### Requirement: The home points to a failed synchronization

The administrator home SHALL list "Sincronização com falha" when the latest
finished run of any synchronized data failed.

#### Scenario: Latest run failed

- **WHEN** the latest finished run of a data kind is a failure
- **THEN** the home shows the item with that error

#### Scenario: A later success

- **WHEN** every data kind succeeded after its failures
- **THEN** the home does not show the item
