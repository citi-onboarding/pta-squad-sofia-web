## 1. SDD

- [x] 1.1 Write proposal, design, and the `customers` delta spec
- [x] 1.2 Run `pnpm spec:validate`

## 2. Red

- [ ] 2.1 Developer writes the tests: button disabled while the call runs; new profile and new time on success; 429 and 503 messages with the previous data kept; fallback message; time from `dataAsOf`
- [ ] 2.2 Run the tests and confirm they fail

## 3. Green

- [ ] 3.1 Profile schema with optional `refreshedAt` and `dataAsOf`
- [ ] 3.2 Refresh API call and mutation
- [ ] 3.3 Button and time in the profile
- [ ] 3.4 Run the narrow tests until green

## 4. Refactor

- [ ] 4.1 Remove duplication, keep all tests green

## 5. Consolidation

- [ ] 5.1 `pnpm verify` (typecheck, lint, tests, `spec:validate`)
