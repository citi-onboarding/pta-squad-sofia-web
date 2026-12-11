## 1. SDD

- [x] 1.1 Read `route-access.ts`, `router.tsx`, their tests, the S3-04
      `dashboard` spec, RN-08, and PRD 4.2 and 10.1, and write this change.

## 2. Red

- [x] 2.1 The developer updates the tests: `route-access.test.ts` (roles of
      both routes, finance menu and account items, seller and admin without
      them), `router.test.tsx` (finance opens both screens with the API data,
      the manager keeps them, seller and admin get "Você não tem acesso a esta
      página"), `app-layout.test.tsx` (finance sidebar and account menu), and
      `e2e/dashboard.spec.ts` (finance opens both screens, with axe).
- [x] 2.2 Run the tests and confirm the finance ones fail.

## 3. Green

- [ ] 3.1 Add `FINANCE` to `/painel` and `/painel/atraso` in `route-access.ts`.
- [ ] 3.2 Run the tests and confirm they pass.

## 4. Refactor

- [ ] 4.1 Review names and comments, keeping every test green.

## 5. Consolidation

- [ ] 5.1 Run `pnpm format:check`, `pnpm verify`, `pnpm test:coverage`,
      `pnpm build`, and `pnpm test:e2e`.
- [ ] 5.2 Run `pnpm spec:validate` and write
      `docs/changes/open-dashboard-to-finance.md`.
