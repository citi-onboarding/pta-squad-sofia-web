---
change_id: add-user-administration
date: 2026-12-10
status: in-progress
owners: [Luiz Fernando]
tags: [access, administrator, password, audit]
related_adrs: []
openspec_change: openspec/changes/add-user-administration/
---

# User administration, mandatory password change, and audit (web)

## Objective

The administrator needs to create the DistriLux accounts, link each seller to the
ERP portfolio, hand out temporary passwords, and see who changed what (US-029).
This change gives the portal the "Usuários", "Auditoria", and "Trocar senha"
screens and the forced change of a temporary password (RN-26), on top of the API
change of the same name.

## Change made

- `src/features/access/`: endpoint functions with Zod schemas for users, ERP
  sellers, and audit events; the users table, the create/edit dialog, the
  temporary-password dialog, and the audit table. It imports only `src/shared`.
- `src/features/auth/`: `mustChangePassword` in the session user, `changePassword`,
  `ChangePasswordForm`, and `session.refreshUser()`, which reads `/auth/me` again
  after the change.
- `src/shared`: `password-policy` (the five rules and messages of the API),
  `PasswordRules`, `SelectField`, and `problemMessage`, which reads the `detail` of
  a problem, or the sentences of a validation problem in `errors`.
- `src/app`: pages `UsersPage`, `AuditPage`, `ChangePasswordPage`; routes
  `/usuarios`, `/auditoria` (ADMIN) and `/trocar-senha` (every role) in
  `route-access.ts`; `RequireRole` sends an account with a pending change to
  `/trocar-senha` before any role check; the layout of such an account offers only
  "Sair".
- "Trocar senha" is offered in the account area (sidebar foot and phone account
  menu), not in the main menu, so it does not change the order the other roles
  already have. The new `account` kind of menu item and `accountFor` carry it.
- The administrator menu order is Início (S3-09), Usuários, Carga do histórico and
  Sincronização com o ERP (S3-09), Auditoria; five tabs on a phone.
- The ERP seller is chosen from `GET /api/v1/admin/erp-sellers`; a seller used by
  another account is disabled in the list.
- The e2e simulated API gained `mustChangePassword`, `/auth/me`, and
  `/auth/password`; `simulated-access.ts` serves the administration routes.

## Resulting behavior

- An administrator lists, creates, edits, deactivates, and reactivates accounts,
  and sets a new temporary password; `400` and `409` messages of the API are shown.
- Deactivating asks for a confirmation (it ends the person's sessions); reactivating does not.
- A `409` on create or edit shows "Já existe uma conta com este e-mail ou vendedor do ERP." (the API's text is in English and has no code).
- The administrator's own row has no deactivate and no temporary password, and the
  role field of their own edit is disabled.
- "Auditoria" lists the events newest first, with old and new role or status and
  only the names of changed profile fields.
- An account with a temporary password lands on "Trocar senha" after sign-in and
  after a reload, cannot open another screen, and the portal makes no call but the
  free ones (`/auth/me`, `/auth/password`, `/auth/refresh`, `/auth/logout`).
- Every role changes its own password with the current one and the new one typed
  twice; the policy rules show as met or not while typing.
- Other roles get "sem acesso" on `/usuarios` and `/auditoria`.

## Impact

- Needs the API pull request of the same card merged first (routes, bodies, and
  `mustChangePassword`). The portal tolerates an older API by treating a missing
  flag as false.
- `route-access.ts` is also touched by S3-09; whoever lands second resolves the
  order of the two items between Usuários and Auditoria.
- No new dependency. Passwords live only in the fields: React keeps which rules
  are met, never the text; nothing goes to storage, the URL, or logs.

## Validations executed

After merging `feat/s3-09-admin-telas` (administrator menu: Início, Usuários, Carga do
histórico, Sincronização com o ERP, Auditoria):

- `pnpm verify`: 130 test files, 2862 tests passed; `spec:validate` 19 passed, 0
  failed (`openspec validate add-user-administration --strict` included);
  `skills:check` ok; typecheck and lint clean.
- `pnpm test:coverage --maxWorkers=3`: 130 files, 2862 tests passed; statements
  96.68%, branches 91.73%, functions 96.85%, lines 97.49%. With every core busy the
  default run can time out in typing-heavy tests of other screens; they pass alone.
- `pnpm build`: built.
- `pnpm test:e2e`: 344 passed, 6 skipped, 2 failed, both from the merge (the
  administrator tabs and sidebar list); fixed, and `e2e/admin.spec.ts` and
  `e2e/user-administration.spec.ts` rerun with 30 passed, 0 failed, axe on the three
  screens included.
- Real API (branch `feat/s3-10-usuarios` of the API, local Postgres with the seed):
  two throwaway Playwright flows passed, not kept in the repository. They created a
  seller from the real ERP seller list, signed in with the temporary password, were
  kept on "Trocar senha" and reached the home after the change (the API does not
  revoke the session on a password change), changed a role (the seller's session
  went back to sign-in), deactivated, reactivated, set a new temporary password,
  saw a `409` message, saw "sem acesso" for a sales manager, and read the audit.
  The `409` text of the API is in English and is shown as it comes.
- `pnpm format:check` reports every file on this Windows checkout (CRLF from
  `autocrlf`); the files of the change pass `prettier --check --end-of-line auto`.
  To be confirmed on the Linux CI.

## Related artifacts

- [Proposal](../../openspec/changes/add-user-administration/proposal.md)
- [Design](../../openspec/changes/add-user-administration/design.md)
- [Spec](../../openspec/changes/add-user-administration/specs/access/spec.md)
- [Tasks](../../openspec/changes/add-user-administration/tasks.md)
- ADR: Not applicable (see Implementation notes).

## Usage

Sign in as the administrator and open "Usuários". After creating an account, give
the temporary password to the person; they change it on the first access.

## Implementation notes

- No ADR: the decisions (pending change kept in the session user, a new menu kind)
  are local and reversible.
- `mustChangePassword` is optional in the schema so that older answers still parse.
- The users and audit tables hide secondary columns on a phone and show their
  content under the name or the action.
