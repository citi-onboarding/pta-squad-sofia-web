## Context

The API change `add-user-administration` is the contract. `erpSellerCode` holds the
ERP seller's name as the ERP writes it, with accents; it is picked from a list, never
typed. The sign-in and `/auth/me` answers gain `mustChangePassword`. While it is true
the API answers `403` to every route except `/auth/me`, `/auth/password`,
`/auth/refresh`, and `/auth/logout`.

## Goals / Non-Goals

**Goals:** the three screens, the forced redirect, and no secret kept beyond the field.

**Non-Goals:** the S3-09 screens, pagination, forgot-my-password.

## Decisions

### The pending change lives in the session snapshot

The signed-in user already comes from the session; `mustChangePassword` is read there
with the same Zod schema as the rest of the answer. `RequireRole` sends a signed-in
person with a pending change to `/trocar-senha` before checking the role of the route,
and the layout then renders only that page and the sign-out. A successful change asks the
session to clear the flag, so no sign-in is needed. Alternative rejected: a global
`403` handler, which would call routes that the API will refuse.

### Admin screens in the `access` feature, the password change in `auth`

`src/features/access` holds users, ERP sellers, and audit (the capability name).
Changing the password belongs to the session, so its API call and form stay in
`src/features/auth`. Features do not import each other; the app layer composes them.

### Passwords stay in uncontrolled fields

As in the sign-in form, typed passwords are read from the field at submit and erased
after the answer. The policy rules are shown from the field's current value without
keeping it. The temporary password is typed by the administrator, never generated
with weak randomness: if generated, `crypto.getRandomValues` is used.

### Responses validated at the boundary

Each endpoint function parses its answer with Zod. The `400`/`409` message is read from
the API's error body, with a fixed fallback when it has none.

## Risks / Trade-offs

- [The shapes drift from the API] → the schemas follow the API change; the e2e mocks
  are parsed by the same schemas, and the real API is checked before the PR.
- [S3-09 touches the same route lines] → keep the menu order ready; the second to land
  resolves it.
