## Purpose

Lets the web portal reach the portal API at a configurable address and tell
users whether the API is online, without exposing any secret.

## ADDED Requirements

### Requirement: API status on the home page

The home page SHALL show whether the portal API is reachable.

#### Scenario: API is online

- **WHEN** the API health endpoint responds successfully
- **THEN** the home page shows "API online"

#### Scenario: API is offline

- **WHEN** the API health endpoint fails, times out, or returns an unexpected payload
- **THEN** the home page shows "API fora do ar"

#### Scenario: API status is being checked

- **WHEN** the API health check has not finished yet
- **THEN** the home page shows "Verificando API..."

### Requirement: Configurable API address

The web app MUST send API requests to the address defined in `VITE_API_URL`.

#### Scenario: API address comes from the environment

- **WHEN** `VITE_API_URL` points to an address
- **THEN** the health request is sent to that address

### Requirement: No secrets in public configuration

The web app MUST NOT expose the ERP key in `.env.example` or in the production build.

#### Scenario: Production build is inspected

- **WHEN** the production build is generated
- **THEN** no ERP key appears in its files

#### Scenario: Example configuration is inspected

- **WHEN** `.env.example` is read
- **THEN** it contains only public, fictitious values
