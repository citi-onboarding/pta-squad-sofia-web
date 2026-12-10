## ADDED Requirements

### Requirement: Only the administrator opens the load report

The portal SHALL offer "Carga do histórico" only to the administrator, in the
menu and, on a phone, as the "Carga" tab.

#### Scenario: Another role

- **WHEN** a seller, a sales manager, or finance opens the page
- **THEN** the page says they have no access and the report is not requested

#### Scenario: Administrator on a phone

- **WHEN** the administrator uses the tab bar
- **THEN** "Carga" opens the page

### Requirement: Each file is summarized

The page SHALL show, for each file, the rows read, loaded, corrected, discarded,
and pending, and SHALL say "Confere" only when read equals loaded plus discarded
plus pending.

#### Scenario: Sums match

- **WHEN** the three files add up
- **THEN** each of them says "Confere"

#### Scenario: A sum does not match

- **WHEN** a file does not add up
- **THEN** that file does not say "Confere"

### Requirement: Reasons and rules are explained in Portuguese

The page SHALL group the discarded and pending rows of each file by reason, with
counts, and SHALL show the rule impacts in the titles file under "Correções e
descartes". Reasons and rules SHALL be shown in Portuguese, keeping the original
text of what it does not know.

#### Scenario: Combined or unknown reason

- **WHEN** a reason joins several with ";" or is unknown
- **THEN** the known parts are translated, the others stay as received

### Requirement: Rows can be filtered and opened

The page SHALL list the pending and discarded rows with their reason and
position, filter them by file and by destination, and show the original row as
"column: value" only after "Ver linha original", until "Fechar".

#### Scenario: Open a pending row

- **WHEN** the administrator opens a pending row
- **THEN** its original columns and values are shown with its reason

#### Scenario: Filter by file

- **WHEN** a file is chosen
- **THEN** only that file and its rows are shown

#### Scenario: More rows than listed

- **WHEN** the files have more than 500 discarded and pending rows
- **THEN** the page says "Mostrando as 500 primeiras de N linhas"

### Requirement: Report states

The page SHALL show a skeleton while loading, an error with "Tentar novamente"
when reading fails, and, when the load never ran, "A carga ainda não rodou" with
the command `pnpm history:load`.

#### Scenario: Never ran

- **WHEN** the API answers 404
- **THEN** the empty state shows the command

#### Scenario: Failure and retry

- **WHEN** reading fails and the administrator asks again
- **THEN** the report is requested again

### Requirement: An unfinished load is said

When the last run did not succeed, the page SHALL say its situation with a
status mark above the report: "Carga em andamento" for `RUNNING`, "A última
carga falhou" for `FAILED`, and "Situação da última carga desconhecida" for any
other value. A successful run SHALL show no mark.

#### Scenario: Load running

- **WHEN** the last run is `RUNNING`
- **THEN** the page says "Carga em andamento" in the information tone

#### Scenario: Load failed

- **WHEN** the last run is `FAILED`
- **THEN** the page says "A última carga falhou" in the error tone

#### Scenario: Load succeeded

- **WHEN** the last run is `SUCCEEDED`
- **THEN** no situation is said

### Requirement: The home points to pending rows

The administrator home SHALL be titled "Início", SHALL list under "Precisa de
você" the pending rows of the load as "N linhas para conferir em 3 arquivos",
SHALL say "Tudo em dia." when nothing needs attention, and SHALL link to the two
administrator screens only.

#### Scenario: Pending rows

- **WHEN** the latest load has pending rows
- **THEN** the home lists them with a way to see them

#### Scenario: Nothing to do

- **WHEN** nothing is pending and no synchronization failed
- **THEN** the home says "Tudo em dia."

#### Scenario: Unknown state

- **WHEN** the home cannot read a report
- **THEN** it does not say "Tudo em dia." and offers to try again
