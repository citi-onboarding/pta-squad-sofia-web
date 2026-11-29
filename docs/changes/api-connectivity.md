---
change_id: api-connectivity
date: 2026-11-25
status: in-progress
owners: [giovannareis7]
tags: [web, api, routing, sprint-1]
related_adrs: []
openspec_change: openspec/changes/api-connectivity/
---

# Web foundation connected to the portal API

## Objective

Prove that the DistriLux web app reaches the portal API before any business
screen is built, and adapt the boilerplate to the project (task C0, TEC-01).

## Change made

- Added the `api-connectivity` feature: a health request to
  `GET /health/live` validated with Zod, a TanStack Query definition with
  retries disabled, and a status component.
- The app layer creates the API client once (`src/app/api-client.ts`) from
  `VITE_API_URL` and injects it into the feature.
- Added an application layout route; the home and not-found pages render
  inside it.
- Replaced the boilerplate home page content and removed the example
  feature with `pnpm remove:example`.
- Added a default MSW handler for `/health/live` so every test that renders
  the home page has a simulated API.
- Rewrote the README with the steps to run the app against the local API and
  common Windows issues.

## Resulting behavior

- The home page shows "Verificando API..." while the check is pending.
- It shows "API online" when the API health endpoint responds.
- It shows "API fora do ar" when the API fails, is unreachable, times out, or
  returns an unexpected payload.
- Every base route renders inside the layout, with the "DistriLux" header.
- An unknown route shows the not-found page inside the layout.

## Impact

- Unblocks the business screens of the next sprints.
- Consumes the existing `GET /health/live` endpoint; no API change. The API's
  `CORS_ORIGINS` already allows `http://localhost:5173`.
- No new dependencies. No secrets in `.env.example` or in the production
  build.
- The mobile app is out of scope and will have its own change.

## Validations executed

- `pnpm verify` (typecheck, lint, tests, OpenSpec, skills): passed, 62/62
  tests.
- `pnpm format:check`: passed.
- `pnpm test:coverage`: passed, about 99% of statements covered.
- `pnpm build`: passed; `dist/` searched for the ERP key value and ERP URLs
  with no match.
- `pnpm test:e2e`: passed, 3/3 tests, including the axe accessibility check.
- `openspec validate api-connectivity --strict`: valid.
- Manual check with `pnpm dev` and the local API: "API online" with the API
  running, "API fora do ar" with the API container stopped, no console
  errors.

## Related artifacts

- Proposal: `openspec/changes/api-connectivity/proposal.md`
- Specifications: `openspec/changes/api-connectivity/specs/api-connectivity/spec.md`,
  `openspec/changes/api-connectivity/specs/app-shell/spec.md`
- Design: `openspec/changes/api-connectivity/design.md`
- Tasks: `openspec/changes/api-connectivity/tasks.md`
- ADRs: Not applicable (local, reversible change).

## Usage

Follow "Run locally" in the README: start the API, copy `.env.example` to
`.env`, run `pnpm dev`, and open http://localhost:5173.

## Implementation notes

- The status is checked once when the page opens; there is no polling.
- A hung API takes up to the client's default timeout (10 seconds) before
  "API fora do ar" appears.
- `/health/live` reports "online" even if the API's database is down; database
  health is out of the web app's scope.
- The project is still named "Vite Boilerplate" (`VITE_APP_NAME`, browser
  title). Renaming it is pending a squad decision, possibly with
  `pnpm init:project`.
