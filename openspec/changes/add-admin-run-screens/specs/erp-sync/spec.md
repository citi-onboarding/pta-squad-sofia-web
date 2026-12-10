## ADDED Requirements

### Requirement: Only the administrator opens the runs

The portal SHALL offer "Sincronização com o ERP" only to the administrator, in
the menu and, on a phone, as the "ERP" tab.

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

#### Scenario: Full synchronization list

- **WHEN** the synchronization list has 50 runs
- **THEN** it says "As 50 mais recentes"

#### Scenario: Full list of a job

- **WHEN** some job has 20 runs in the list
- **THEN** the jobs table says "As 20 mais recentes de cada rotina"

### Requirement: Errors are explained in Portuguese

The portal SHALL show the recorded error of a run in Portuguese, on the runs
page and on the home, keeping the original text of what it does not know. In a
job message, one reason shared by every failed data kind SHALL be written once,
followed by their names; different reasons SHALL be listed by data kind.

#### Scenario: ERP down

- **WHEN** a run recorded "listReceivables failed with 503."
- **THEN** it reads "ERP fora do ar (503)"

#### Scenario: Same reason for every data kind

- **WHEN** a job failed for customers, products, and receivables with 503
- **THEN** it reads "ERP fora do ar (503) em clientes, produtos e títulos"

#### Scenario: Unknown message

- **WHEN** the message is not a known format
- **THEN** it is shown as recorded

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
