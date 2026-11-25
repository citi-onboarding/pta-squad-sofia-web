## Why

The DistriLux web portal must reach the portal API before any business
screen (login, orders) can be built. The repository still carries the
boilerplate example feature and does not yet prove that it can talk to the
API.

## What Changes

- Show the API status on the home page: "API online" when the API health
  endpoint responds, "API fora do ar" when it does not.
- Send API requests to the address defined in `VITE_API_URL`, through the
  existing API client.
- Render every base route inside a shared application layout, and show the
  not-found page for unknown routes.
- Remove the boilerplate example feature with its tests and mocks.
- Update the README with the steps to run the project.

Out of scope: login and access control, business screens, and the mobile
app (covered by its own change in the mobile repository).

## Capabilities

### New Capabilities

- `api-connectivity`: the web app reaches the portal API at the configured
  address and shows whether the API is online.
- `app-shell`: the shared layout around every base route and the not-found
  page for unknown routes.

### Modified Capabilities

None.

## Impact

- **Business:** unblocks the business screens planned for the next sprints.
- **Security:** `.env.example` and the production bundle contain no keys or
  secrets; every `VITE_` variable is public (PRD RN-14). The web app talks
  only to the portal API, never to the ERP.
- **API contract:** consumes the existing `GET /health/live` endpoint. No
  API change is required.
- **Code:** `src/app/router.tsx`, `src/app/routes/`, a new
  `src/features/api-connectivity/`, removal of `src/features/example/`,
  `.env.example`, and `README.md`.
- **Dependencies:** none added.
