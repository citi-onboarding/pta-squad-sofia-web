## ADDED Requirements

### Requirement: Refresh the customer now

The profile SHALL show an "Atualizar agora" button next to the "Atualizado em"
badge of the available credit. The badge SHALL keep showing the time of the
last synchronization, unchanged by a refresh (decided in the S3-13 review, 2026-12-11).
Activating the button SHALL ask the API to refresh the customer. While the
request runs, the button SHALL be disabled and read "Atualizando…". On success
the screen SHALL show the profile in the answer and the message "Cliente
atualizado em DD/MM/AAAA, HH:MM" with the refresh time in Recife.

#### Scenario: Button next to the last sync badge

- **WHEN** the profile opens and the last synchronization is known
- **THEN** the "Atualizado em" badge with that time and the enabled "Atualizar agora" button are shown with the available credit

#### Scenario: Button disabled while refreshing

- **WHEN** a person activates "Atualizar agora" and the API has not answered yet
- **THEN** the button is disabled and reads "Atualizando…"

#### Scenario: New data and new time

- **WHEN** the API answers the refresh with a new available credit and `refreshedAt` 2026-12-11T17:25:00Z
- **THEN** the screen shows the new available credit and "Cliente atualizado em 11/12/2026, 14:25"
- **AND** the "Atualizado em" badge still shows the last synchronization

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
