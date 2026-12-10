## 1. SDD

- [x] 1.1 Review the proposal, specs, and design with the developer
- [x] 1.2 Run `openspec validate add-user-administration --strict`

## 2. Red

- [x] 2.1 Developer writes the tests of each cycle before its production code
- [x] 2.2 Cycle 1: endpoints and schemas (users, ERP sellers, audit, password, `mustChangePassword`)
- [x] 2.3 Cycle 2: the pending change in the session, the redirect, and the lock
- [x] 2.4 Cycle 3: "Trocar senha"
- [x] 2.5 Cycle 4: "Usuários"
- [x] 2.6 Cycle 5: "Auditoria", routes, and menu order
- [x] 2.7 Cycle 6: end-to-end tests and axe, with the simulated API

## 3. Green

- [x] 3.1 Cycle 1
- [x] 3.2 Cycle 2
- [x] 3.3 Cycle 3
- [x] 3.4 Cycle 4
- [x] 3.5 Cycle 5
- [x] 3.6 Cycle 6

## 4. Refactor

- [x] 4.1 Each cycle

## 5. Consolidation

- [x] 5.1 Run `pnpm typecheck`, `pnpm format:check`, `pnpm verify`, `pnpm test:coverage`, `pnpm build`, `pnpm test:e2e`, and strict OpenSpec validation
- [x] 5.2 (done with the simulated API; the real API run waits for its merge) Check the real integration locally with the API of the same card
- [x] 5.3 Write `docs/changes/add-user-administration.md` and evaluate an ADR
- [ ] 5.4 Prepare the pull request with `[task:S3-10]`, after the API pull request is merged
