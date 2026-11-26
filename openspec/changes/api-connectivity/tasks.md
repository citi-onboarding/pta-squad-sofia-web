## 1. SDD

- [x] 1.1 Get the proposal, specs, and design reviewed by the squad before writing code
- [x] 1.2 Run `openspec validate api-connectivity --strict` and fix any issue

## 2. Red

- [x] 2.1 Developer writes the automated tests for every scenario before any production code
- [x] 2.2 Test: the home page shows "API online" when the health endpoint responds with `{"status":"ok"}` (MSW)
- [x] 2.3 Test: the home page shows "API fora do ar" when the health endpoint fails, times out, or returns an unexpected payload (MSW)
- [x] 2.4 Test: the home page shows "Verificando API..." while the health check is pending
- [x] 2.5 Test: the health request is sent to the address defined in `VITE_API_URL`
- [x] 2.6 Test: the home page renders inside the application layout
- [x] 2.7 Test: an unknown route renders the not-found page inside the application layout
- [x] 2.8 Run the new tests and confirm they fail for the expected reason

## 3. Green

- [x] 3.1 Run `pnpm remove:example` and fix imports, tests, and mocks that depended on the example
- [x] 3.2 Add the health request function and its Zod schema under `src/features/api-connectivity/`
- [x] 3.3 Add the health query hook with retries disabled
- [x] 3.4 Add the API status component with the online, offline, and checking messages
- [x] 3.5 Add the application layout route and move the home and not-found routes inside it
- [x] 3.6 Replace the boilerplate home page content with DistriLux content and the API status
- [x] 3.7 Run the tests and confirm they pass

## 4. Refactor

- [x] 4.1 Improve names and structure without changing behavior, keeping all tests green
- [x] 4.2 Run `pnpm verify` (lint and typecheck)

## 5. Consolidation

- [x] 5.1 Confirm `.env.example` contains only public, fictitious values and no ERP key
- [x] 5.2 Run `pnpm build` and confirm no ERP key appears in the build output
- [x] 5.3 Update `README.md` with the steps to run the project against the local API
- [x] 5.4 Check manually with `pnpm dev` and the local API: status shown, no console errors, no CORS block
- [x] 5.5 Run `pnpm format:check`, `pnpm verify`, `pnpm test:coverage`, `pnpm build`, and `pnpm test:e2e`
- [x] 5.6 Run `openspec validate api-connectivity --strict`
- [x] 5.7 Write `docs/changes/api-connectivity.md` from `docs/templates/change.md` and confirm no ADR is needed
- [x] 5.8 Open the pull request to `develop` with the repository template

## 6. CI fix

- [x] 6.1 Test: the API client uses the global `fetch` available at request time
- [x] 6.2 Resolve `fetch` at request time in the shared API client
- [x] 6.3 Restore the default wait in the router test
- [ ] 6.4 Run `pnpm verify` with the local API stopped and confirm that CI passes
