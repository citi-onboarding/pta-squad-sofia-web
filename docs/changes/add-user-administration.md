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
- The administrator menu order is Usuários, (S3-09 items), Auditoria.
- The ERP seller is chosen from `GET /api/v1/admin/erp-sellers`; a seller used by
  another account is disabled in the list.
- The e2e simulated API gained `mustChangePassword`, `/auth/me`, and
  `/auth/password`; `simulated-access.ts` serves the administration routes.

## Resulting behavior

- An administrator lists, creates, edits, deactivates, and reactivates accounts,
  and sets a new temporary password; `400` and `409` messages of the API are shown.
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

- `pnpm exec openspec validate add-user-administration --strict` (`pnpm
spec:validate`): 18 passed, 0 failed.
- `pnpm typecheck`: no error.
- `pnpm verify`: 121 test files, 2650 tests passed; `skills:check` ok.
- `pnpm test:coverage`: see the pull request for the final numbers (the run is
  sensitive to a loaded machine: timing tests of other screens may time out).
- `pnpm build`: built.
- `pnpm test:e2e`: 254 passed, 6 skipped, 0 failed, including
  `e2e/user-administration.spec.ts` with axe on the three screens.
- `pnpm format:check` reports every file on this Windows checkout (CRLF from
  `autocrlf`); the files of the change pass `prettier --check --end-of-line auto`.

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
