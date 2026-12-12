# Change Documentation

This directory holds the living documentation for each shipped feature or
change in this project.

Each file describes the current state of a change — not a changelog of what
happened over time, but a snapshot of what exists and how it works, kept up
to date as the change evolves.

## How to create a new change doc

1. Copy `docs/templates/change.md` into this directory.
2. Rename it to match the OpenSpec `change-id` for this change (same
   identifier used in `openspec/changes/`).
3. Fill in the front matter and all required sections (`Objective`,
   `Change made`, `Resulting behavior`, `Impact`, `Validations executed`,
   `Related artifacts`). `Usage` and `Implementation notes` are optional.
4. The doc is created or updated within the same branch/PR as the change
   itself, finalized during Consolidation — after tests pass and
   `openspec validate --strict` succeeds — not written after the fact in a
   separate PR.
5. If this change also produced an architectural decision that meets the ADR
   trigger criteria (see `docs/adr/README.md`), open a corresponding
   `docs/adr/NNNN-*.md` and reference it via `related_adrs` in this doc's
   front matter. Most changes won't need one — that's expected, not a gap.
6. Open a Pull Request for team review.
7. After merge, update the table below.

## Index

| Change ID                                                       | Title                                                             | Status      | Related ADRs |
| --------------------------------------------------------------- | ----------------------------------------------------------------- | ----------- | ------------ |
| [add-role-home](add-role-home.md)                               | Home of each role and the seller's customers in high risk (S3-12) | in-progress | —            |
| [add-customer-list](add-customer-list.md)                       | Customer list on /clientes                                        | in-progress | —            |
| [add-customer-refresh](add-customer-refresh.md)                 | "Atualizar agora" in the customer profile (S3-13)                 | in-progress | —            |
| [add-order-review](add-order-review.md)                         | Order proposal review on /triagem (S3-05)                         | in-progress | —            |
| [add-user-administration](add-user-administration.md)           | User administration and audit (S3-10)                             | in-progress | —            |
| [add-weekly-dashboard](add-weekly-dashboard.md)                 | Weekly dashboard and overdue customers (S3-04)                    | in-progress | —            |
| [add-contract-review](add-contract-review.md)                   | Contract review from a PDF (S3-06)                                | in-progress | —            |
| [add-triage-result](add-triage-result.md)                       | Triage result block                                               | in-progress | —            |
| [add-contracts-list](add-contracts-list.md)                     | Contracts list with notice deadlines (S3-03)                      | in-progress | —            |
| [add-document-upload](add-document-upload.md)                   | Document upload and preview for triage (S3-02a)                   | in-progress | —            |
| [add-sign-in-and-route-access](add-sign-in-and-route-access.md) | Sign-in, session, and access by role in the portal                | in-progress | ADR-0008     |
| [add-design-system-foundation](add-design-system-foundation.md) | Design system in the web                                          | in-progress | ADR-0007     |
| Change ID                                                       | Title                                                             | Status      | Related ADRs |
| --------------------------------------------------------------- | ----------------------------------------------------------        | ----------- | ------------ |
| [add-orders-all-sellers](add-orders-all-sellers.md)             | Orders of every seller for the manager and finance (S3-15)        | in-progress | —            |
| [add-contract-notices](add-contract-notices.md)                 | Contract notices for the manager (S3-16)                          | in-progress | —            |

| [add-order-review](add-order-review.md) | Order proposal review on /triagem (S3-05) | in-progress | — |
| [add-user-administration](add-user-administration.md) | User administration and audit (S3-10) | in-progress | — |
| [add-weekly-dashboard](add-weekly-dashboard.md) | Weekly dashboard and overdue customers (S3-04) | in-progress | — |
| [add-contract-review](add-contract-review.md) | Contract review from a PDF (S3-06) | in-progress | — |
| [add-triage-result](add-triage-result.md) | Triage result block | in-progress | — |
| [add-contracts-list](add-contracts-list.md) | Contracts list with notice deadlines (S3-03) | in-progress | — |
| [add-document-upload](add-document-upload.md) | Document upload and preview for triage (S3-02a) | in-progress | — |
| [add-sign-in-and-route-access](add-sign-in-and-route-access.md) | Sign-in, session, and access by role in the portal | in-progress | ADR-0008 |
| [add-design-system-foundation](add-design-system-foundation.md) | Design system in the web | in-progress | ADR-0007 |

| Change ID                                                       | Title                                                   | Status      | Related ADRs |
| --------------------------------------------------------------- | ------------------------------------------------------- | ----------- | ------------ |
| [open-dashboard-to-finance](open-dashboard-to-finance.md)       | Dashboard and overdue customers open to finance (S3-17) | in-progress | —            |
| [add-order-review](add-order-review.md)                         | Order proposal review on /triagem (S3-05)               | in-progress | —            |
| [add-user-administration](add-user-administration.md)           | User administration and audit (S3-10)                   | in-progress | —            |
| [add-weekly-dashboard](add-weekly-dashboard.md)                 | Weekly dashboard and overdue customers (S3-04)          | in-progress | —            |
| [add-contract-review](add-contract-review.md)                   | Contract review from a PDF (S3-06)                      | in-progress | —            |
| [add-triage-result](add-triage-result.md)                       | Triage result block                                     | in-progress | —            |
| [add-contracts-list](add-contracts-list.md)                     | Contracts list with notice deadlines (S3-03)            | in-progress | —            |
| [add-document-upload](add-document-upload.md)                   | Document upload and preview for triage (S3-02a)         | in-progress | —            |
| [add-sign-in-and-route-access](add-sign-in-and-route-access.md) | Sign-in, session, and access by role in the portal      | in-progress | ADR-0008     |
| [add-design-system-foundation](add-design-system-foundation.md) | Design system in the web                                | in-progress | ADR-0007     |

<!--
Add one row per change doc.
Possible status values: in-progress · shipped · deprecated
Leave "Related ADRs" as — when the change didn't meet the ADR trigger criteria.
-->
