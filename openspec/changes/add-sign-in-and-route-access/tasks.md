## 1. SDD

- [x] 1.1 Review the proposal, specs, and design with the developer
- [x] 1.2 Write ADR-0008
- [x] 1.3 Run `openspec validate add-sign-in-and-route-access --strict`

Each cycle below has its own Red, Green, and Refactor, with a pause before each.

## 2. Red

- [ ] 2.1 Developer writes the tests of each cycle before its production code
- [x] 2.2 Cycle 1: API functions and errors without bodies
- [x] 2.3 Cycle 2: session storage, sign-in, and attempts
- [x] 2.4 Cycle 3: renewal, confirmed `401`, sign-out, and the hooked client
- [x] 2.5 Cycle 4: route map, menu items, and `RequireRole`
- [x] 2.6 Cycle 5, on the S2-01 components: sign-in, no-access, and not-available pages, and the route map connected to `router.tsx`
- [x] 2.7 Cycle 6, on the S2-01 components: layout, menu, home, and reserved pages
- [x] 2.8 Cycle 7, after the pages: end-to-end tests and axe, with simulated answers parsed by the portal's Zod schemas and no fixed waits
- [x] 2.9 Shared query client: nothing is read again when the connection comes back (Red, Green, and proofs)

## 3. Green

- [x] 3.1 Cycle 1
- [x] 3.2 Cycle 2
- [x] 3.3 Cycle 3
- [x] 3.4 Cycle 4
- [x] 3.5 Cycle 5: connect the route map and `RequireRole` to `router.tsx` together with the `/entrar` page
- [x] 3.6 Cycle 6
- [x] 3.7 Cycle 7: add the end-to-end job with the simulated API to `.github/workflows/ci.yml`, keeping the report and the screenshots when it fails
- [x] 3.8 Cycle 7: break a visible text, record that the job's tests fail, and restore it
- [x] 3.9 Cycle 7: run the end-to-end tests against the real API, locally, and record the result

## 4. Refactor

- [x] 4.1 Cycle 1
- [x] 4.2 Cycle 2: nothing to change
- [x] 4.3 Cycle 3: nothing to change
- [x] 4.4 Cycle 4: nothing to change
- [x] 4.5 Cycle 5
- [x] 4.6 Cycles 6 and 7: nothing to change

## 5. Consolidation

- [x] 5.1 Write "Como registrar uma rota nova" in the README
- [ ] 5.2 Run `pnpm typecheck`, `pnpm format:check`, `pnpm verify`, `pnpm test:coverage`, `pnpm build`, `pnpm test:e2e`, and strict OpenSpec validation
- [x] 5.3 Check the real integration locally
- [x] 5.4 Write `docs/changes/add-sign-in-and-route-access.md` and confirm the ADR
- [ ] 5.5 Prepare the pull request with `[task:S2-02]`
