## 1. SDD

- [x] 1.1 Write proposal, design, and the `customers` delta spec
- [x] 1.2 Run `pnpm spec:validate`

## 2. Red

- [x] 2.1 Developer writes the tests: button next to the last sync badge; button disabled while the call runs; new profile and "Cliente atualizado em" on success; 429 and 503 messages with the previous data kept; fallback message; e2e with axe
- [x] 2.2 Run the tests and confirm they fail

## 3. Green

- [x] 3.1 Profile schema with optional `refreshedAt` and `dataAsOf`
- [x] 3.2 Refresh API call and mutation
- [x] 3.3 Button and time in the profile
- [x] 3.4 Run the narrow tests until green

## 4. Refactor

- [x] 4.1 Remove duplication, keep all tests green

## 5. Consolidation

- [x] 5.1 `pnpm verify` (typecheck, lint, tests, `spec:validate`)
