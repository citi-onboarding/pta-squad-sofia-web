---
change_id: add-sign-in-and-route-access
date: 2026-12-01
status: in-progress
owners: [giovannareis7]
tags: [web, auth, session, routing, layout, sprint-2]
related_adrs: [ADR-0008]
openspec_change: openspec/changes/add-sign-in-and-route-access/
---

# Sign-in, session, and access by role in the portal

## Objective

Nobody could sign in to the portal, and anyone could open any page. This change
lets each person sign in, stay signed in only while they use the portal, and see
only the pages of their role (task S2-02, US-001).

## Change made

- `src/features/auth/`: the API calls (sign-in, renewal, current user, sign-out),
  the session, the count of refused attempts, and the sign-in form. Unexpected
  answers become errors without body or tokens.
- `src/app/`: one session and one `apiClient` for every screen, the route map
  (`route-access.ts`) with `RequireRole`, the router built from the map, the
  sign-in, no-access, not-available, home, and reserved pages, and the layout.
- `src/shared/lib/query/create-query-client.ts`: `refetchOnReconnect: false`.
  The connection coming back happens without anyone there and would renew the
  session. The file is shared by every feature.
- End-to-end tests with an API simulated in the browser, run by a new CI job, and
  a separate file for the real API, run locally.

Decisions not in the specification:

- The access token is only in memory, and the refresh token only in the tab's
  session storage (`distrilux.session`). The session is renewed when a call needs
  it, once for every caller, never by a timer (ADR-0008).
- A `401` on any call is confirmed with `/me` before anything ends. Only a
  refused renewal ends the session. The card asked to end the session on a `401`
  from any call; this difference was approved by Sofia (PM) on 2026-12-02.
- The page kept for after sign-in comes from the navigation state, checked with
  Zod, and only a path of this portal is followed. An address such as
  `//example.com` leads home.
- `RequireRole` gives the signed-in person to the pages through a context, and
  starts them again when a renewal changes the role, so an open page shows
  nothing read with the previous role (RN-08).
- The feature was written by hand with the folders of `pnpm gen:feature`. The
  generator refuses an existing folder, so it would have run before the tests,
  and everything it writes is an example to delete.

## Resulting behavior

- Without a session, any page leads to `/entrar`, and to the page asked for
  after sign-in. A signed-in person who opens `/entrar` goes home.
- Each message is a box with an icon, a title, and a sentence when there is
  one. Wrong credentials and a locked account show the same "E-mail ou senha
  incorretos.", in the attention tone. From the fifth refusal of the same email
  in the tab, the page shows "Muitas tentativas." and "Aguarde 15 minutos e tente
  de novo." in the error tone, with a clock, for 15 minutes, and the button stays
  active. Only a SHA-256 hash of the email is stored.
- An unavailable service shows "Não foi possível entrar agora." and "Tente de
  novo em instantes." and keeps what was typed.
- After 8 idle hours, the API refuses the renewal, and the person sees "Sua
  sessão expirou" and "Entre de novo para continuar." in the information tone,
  with a clock, and returns to the same page after sign-in.
- A "Mostrar" button inside the password field shows the password, with the
  mouse or the keyboard, and "Ocultar" hides it again.
- The sign-in page has the client's logo and the still drawing of the opening
  composition (`DESIGN.md`) on the navy block; the sidebar and the top strip have
  the logo for light backgrounds.
- A reload keeps the person on the same page. A new tab asks to sign in.
- A role outside the map sees "Você não tem acesso a esta página" at the same
  address. A route without a screen yet shows "Esta página ainda não está
  disponível".
- The administrator has only the simple home, without items in the menu in this
  sprint.
- Dashboard and Contracts: routes protected, but out of the menu until Sprint 3.
- From 760px, a sidebar with the menu of the role, "Novo pedido" for sellers and
  sales managers, the badge, the person, and "Sair". Below 760px, a top strip with
  the logo and an account button with the person's name, profile, and "Sair",
  and the badge in one line right below it, as in the prototype. The tab bar at the bottom has the menu of the role and, in the middle,
  "Novo pedido" only for sellers and sales managers; it has neither "Sair" nor the
  badge.
- The badge fetches the time when the window gets the focus back (S2-01). Coming
  back to the window is real use, so it does not break the 8 hours;
  `refetchOnReconnect: false` still applies.
- "Sair" revokes the session in the API, erases the session and every cached
  query, and the back button does not reopen the page.

## Impact

- **Other tasks:** S2-05, S2-06, S2-08, and S2-09 register their screens in the
  route map, receive the `apiClient` from the app, and read the person with
  `useSessionUser()`. The menu stays empty until a screen is ready.
- **Shared files:** `create-query-client.ts` (`refetchOnReconnect: false`),
  `src/shared/testing/msw/handlers.ts` (an answer for the badge), and
  `src/app/providers-toast.test.tsx` from S2-01, which now signs in first and
  mocks the new home page, because the home requires a session. Two S2-01
  components gained an option: `Alert` an `icon` (and it marks its tone), and
  `TextField` an `action` inside the field.
- **API:** no change here. The idle limit is in the API change
  `add-session-idle-timeout`. The badge calls `GET /api/v1/erp-sync/status`; while
  the API has no such route, it shows "Atualizado em: sem informação".
- **CI:** a new `e2e` job, with a simulated API and no secret. It keeps the
  report and the screenshots when it fails.
- **Environment:** no new variable for the portal.
- **Risk:** high, because it handles sign-in, session, and permissions. The API
  checks every call again; the portal is never the only barrier.
- **Rollback:** revert the merge commit. There is no migration in the web.

## Validations executed

Run locally, one process at a time, on 2026-12-02, after the rebase on
`develop` (`f310e3b`), which already has #8 (S2-01) and #7 (`DESIGN.md`).

- `pnpm format:check` → "All matched files use Prettier code style!"
- `pnpm verify` → typecheck and lint without errors; 48 test files, 1043 tests
  passed, `tokens.test.ts` of S2-01 included; OpenSpec 4 passed, 0 failed;
  skills check passed.
- `pnpm test:coverage` → 1043 tests passed; all files 98.44% statements, 97.13%
  branches, 97.4% functions, 99.1% lines; thresholds met.
- `pnpm build` → built.
- `pnpm test:e2e` → 108 passed; 6 skipped, the real-API file, which runs only on
  request.
- Before the rebase, the job was proved able to fail: with the title "Você não
  tem acesso a esta página" changed, `CI=true pnpm test:e2e` exited with 1, 3
  tests failed, and the report and 9 screenshots were written. The title was
  restored. In that run, `e2e/design-system.spec.ts` (S2-01) failed once and
  passed on retry; it did not fail after the rebase.
- CI of the pull request, on GitHub: passed, including the `e2e` job, as
  reported by the author.
- Real API, local, before the rebase: `e2e/real-api.spec.ts` → 6 passed, as
  reported by the developer who ran it (the password never went through the
  assistant).
- Break proofs: each cycle changed the code on purpose, one behavior at a time,
  and checked that a test failed: 52 changes in cycle 4, 51 in cycle 5, and 21 in
  cycle 6. The ones that passed unnoticed led to two stronger tests in cycle 4,
  one new test in cycle 5, and two pieces of code removed in cycle 5, because
  removing them changed nothing. The e2e tests failed for a broken text, an
  access token stored in the browser, a renewal by a timer, and a sign-out that
  does not call the API.

## Related artifacts

- Proposal: `openspec/changes/add-sign-in-and-route-access/proposal.md`
- Specifications: `openspec/changes/add-sign-in-and-route-access/specs/auth/spec.md`
  and `.../specs/app-shell/spec.md`
- Design: `openspec/changes/add-sign-in-and-route-access/design.md`
- Tasks: `openspec/changes/add-sign-in-and-route-access/tasks.md`
- ADR: [ADR-0008](../adr/0008-portal-session.md)
- API: `add-session-idle-timeout` in `pta-squad-sofia-api`

## Usage

Register a screen: see "How to register a new route" in the README.

Run the end-to-end tests against the real API, locally. Two PowerShell windows,
and the seed password stays in the developer's terminal:

1. In the API, stop anything on port 3001 (`docker compose stop api` when the
   Compose API is running), then:

   ```powershell
   docker compose up -d postgres
   pnpm db:migrate:deploy
   pnpm exec tsx prisma/seed.ts
   $env:CORS_ORIGINS = "http://localhost:5173,http://127.0.0.1:4173"
   pnpm dev
   ```

2. Check it from the other window: `curl.exe http://localhost:3001/health/ready`
   answers `{"status":"ready"}`, and an `OPTIONS` to `/api/v1/auth/login` with the
   origin `http://127.0.0.1:4173` answers `204` with that origin.
3. In the web:

   ```powershell
   $env:E2E_SEED_PASSWORD = Read-Host -MaskInput "Seed password"
   $env:E2E_API = "real"
   pnpm exec playwright test e2e/real-api.spec.ts --project chromium
   Remove-Item Env:E2E_SEED_PASSWORD, Env:E2E_API
   ```

   On PowerShell 5, which has no `-MaskInput`, read the password with:

   ```powershell
   $sec = Read-Host -AsSecureString "Seed password"
   $env:E2E_SEED_PASSWORD = [System.Net.NetworkCredential]::new('', $sec).Password
   Remove-Variable sec
   ```

   The password is `SEED_USER_PASSWORD` of the API, without quotes. The file makes
   6 sign-in attempts, under the API's 10 per minute: wait a minute between runs.

## Implementation notes

- #8 (S2-01) was merged into `develop` with squash (`f310e3b`), and this branch
  was rebased on `develop` with `--onto`, carrying only its own commits.
- The design system keeps only its own breakpoints (`tablet` 760px,
  `desktop-sm` 1024px, `desktop` 1200px), and its test forbids loose values.
  After the rebase, the pages moved to those breakpoints and to the
  `shadow-float` token.
- Who decided: Sofia approved the end-to-end job in CI in this pull request;
  stacking this branch on S2-01 (#8) was announced to the team.
- The logo files come from the prototype: `src/app/assets/logo-on-dark.png`
  and `logo-on-light.png`. The client asked for the logo on the sign-in page, in
  the portal header, and in the app (answers of 2026-11-25).
- Not included, and why: "Esqueci minha senha", "Primeiro acesso", and "Crie sua
  senha", because the API does not have them yet; and "Restam N tentativas",
  "Conta bloqueada", the unlock time, and a disabled button, because the task
  forbids them (they would tell which emails have an account).
- Known limits (ADR-0008): a duplicated tab shares the refresh token; a reload
  during a renewal can lose it, and the person signs in again; the idle time is
  measured on sign-in and renewal, so a session can end up to about 15 minutes
  before 8 hours without calls.
- The badge's schema belongs to S2-01 and is not exported, so its simulated
  answer is checked by the portal, not by the strict schemas of the tests.
- `e2e/design-system.spec.ts` (S2-01) failed once and passed on retry: it reads
  the loaded fonts before the showcase finishes loading. Reported to its author.

## Pending

- Prototype adjustments left for after this pull request: a "Você saiu do
  portal" notice after signing out; "Sair" as an icon button next to the name in
  the sidebar; the account on mobile as a panel from the bottom; and the home
  with the name, the date, and the title "Início".
- Run `e2e/real-api.spec.ts` again: the title of the wrong-password message
  changed after the last run.
