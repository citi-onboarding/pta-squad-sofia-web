## Purpose

Tells people how recent the ERP data on the screen is, with the same badge and
the same time on every screen that shows it.

## ADDED Requirements

### Requirement: Badge with the time of the last synchronization

Screens with ERP data SHALL show the time the API returns as "Atualizado em
DD/MM/AAAA, HH:MM", in Recife time, regardless of the browser's time zone.

#### Scenario: Time available

- **WHEN** the API returns `2026-12-01T12:50:00Z`
- **THEN** the badge shows "Atualizado em 01/12/2026, 09:50"

#### Scenario: Browser in another time zone

- **WHEN** the browser is in a time zone other than Recife
- **THEN** the badge still shows the Recife time

#### Scenario: Never synchronized

- **WHEN** the API returns `null`
- **THEN** the badge shows "Atualizado em: sem informação"

#### Scenario: Invalid time

- **WHEN** the badge receives a value that is not a valid date and time with time zone
- **THEN** it shows "Atualizado em: sem informação" and the screen keeps working

#### Scenario: First load

- **WHEN** the time is still loading for the first time
- **THEN** no badge text is shown

### Requirement: One shared request

Screens open at the same time SHALL share one request for the time.

#### Scenario: Three badges on the same screen

- **WHEN** three parts of the page show the badge
- **THEN** the API is called once and all show the same time

### Requirement: Time refresh

The portal SHALL fetch the time again when the person returns to the tab and
when a screen opens with a time fetched 5 minutes ago or more. It SHALL NOT fetch
the time by itself while the person does nothing.

#### Scenario: Return to the tab

- **WHEN** the person returns to the portal tab
- **THEN** the time is fetched again, even if it was fetched less than a minute ago

#### Scenario: Screen opened with an old time

- **WHEN** a screen with the badge opens and the time was fetched 5 minutes ago or more
- **THEN** the time is fetched again

#### Scenario: Screen opened with a recent time

- **WHEN** a screen with the badge opens and the time was fetched less than 5 minutes ago
- **THEN** the same time is shown without a new request

#### Scenario: Person does nothing

- **WHEN** the tab stays visible for 20 minutes without any action
- **THEN** no new request is made

### Requirement: Failure does not stop the screen

When the time cannot be obtained, the portal SHALL show "Atualizado em: sem
informação", record the error, and keep the screen working.

#### Scenario: API does not respond

- **WHEN** the request fails, for example with 503
- **THEN** the badge shows "Atualizado em: sem informação", the error is recorded, and the rest of the screen keeps working

#### Scenario: Unexpected response

- **WHEN** the response is outside the agreed format, for example `{ "hora": 123 }`
- **THEN** the badge shows "Atualizado em: sem informação" and the contract error is recorded

#### Scenario: Failure after a successful request

- **WHEN** a time was already shown and the next request fails
- **THEN** the badge changes to "Atualizado em: sem informação"

#### Scenario: Time the portal cannot read

- **WHEN** the response has a time with microseconds, for example `2026-12-01T12:50:00.123456Z`
- **THEN** it is treated as outside the agreed format and the contract error is recorded

#### Scenario: Offline

- **WHEN** the person is offline on the first load or on return to the tab
- **THEN** the badge shows "Atualizado em: sem informação" and the error is recorded

#### Scenario: New attempt after a first failure

- **WHEN** the first request failed and the portal tries again
- **THEN** the badge keeps "Atualizado em: sem informação" until the response arrives

#### Scenario: Text written by the API

- **WHEN** the API answers an error with text in its message or body
- **THEN** the record holds only the error type and the status code

#### Scenario: Session refused

- **WHEN** the API answers 401
- **THEN** the session handling of the injected API client is triggered

### Requirement: Cancelled request has no effect

The portal SHALL be able to cancel the request for the time. A cancelled request
SHALL NOT trigger the session handling and SHALL NOT be recorded as an error.

#### Scenario: Request cancelled on sign-out

- **WHEN** the request is open, is cancelled, and the API then answers 401
- **THEN** the session handling is not triggered and no error is recorded
