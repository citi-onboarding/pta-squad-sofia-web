## ADDED Requirements

### Requirement: Refresh the customer now

The profile SHALL show an "Atualizar agora" button next to "Atualizado em" and
the date and time in Recife of the data shown, taken from the profile's
`dataAsOf`, or from the last synchronization when the API does not send it.
Activating the button SHALL ask the API to refresh the customer. While the
request runs, the button SHALL be disabled and read "Atualizando…". On success
the screen SHALL show the profile in the answer and its new time.

#### Scenario: Button disabled while refreshing

- **WHEN** a person activates "Atualizar agora" and the API has not answered yet
- **THEN** the button is disabled and reads "Atualizando…"

#### Scenario: New data and new time

- **WHEN** the API answers the refresh with a new available credit and `dataAsOf` 2026-12-11T17:25:00Z
- **THEN** the screen shows the new available credit and "Atualizado em 11/12/2026, 14:25"

#### Scenario: Time of the data on opening

- **WHEN** the profile opens with `dataAsOf` 2026-12-11T13:00:00Z
- **THEN** the screen shows "Atualizado em 11/12/2026, 10:00"

### Requirement: Refresh refused or ERP unavailable

When the API answers the refresh with `429` or `503`, the screen SHALL keep the
data it showed and SHALL show the message the API sends. Any other failure
SHALL keep the data and show "Não foi possível atualizar agora. Tente de novo."
The button SHALL be enabled again after a failure.

#### Scenario: Refreshed less than a minute ago

- **WHEN** the API answers `429` with "Este cliente foi atualizado há menos de 1 minuto."
- **THEN** the screen shows that message and keeps the previous available credit

#### Scenario: ERP did not answer

- **WHEN** the API answers `503` with "O ERP não respondeu. Os dados abaixo são de 11/12/2026 10:00."
- **THEN** the screen shows that message and keeps the previous data

#### Scenario: Other failure

- **WHEN** the API answers `500`
- **THEN** the screen shows "Não foi possível atualizar agora. Tente de novo." and keeps the previous data
