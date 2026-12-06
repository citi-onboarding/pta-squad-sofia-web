## Context

The API change `add-finance-approval` defines forward, the queue, approve,
refuse, cancel-blocked, and the `approval` field of `GET /api/v1/orders/:id`.
The send block of S2-07 has a `blockedActions` slot shown only for
`CREDIT_BLOCKED`, and shows only the status badge for the other approval
states. Neither the S2-06 order page nor the S2-07 block is in `develop`.

## Decisions

- Contract read by the web (Zod, unknown fields ignored):
  - `POST /api/v1/orders/:id/forward` with `{ justification }` answers
    `{ orderId, status: "AWAITING_FINANCE" }`. The deadline comes in the
    order's `approval`, which the page reloads after the forward.
  - `GET /api/v1/approvals` answers `{ items }`, each with `orderId`,
    `customer { code, legalName }`, `seller { name }`, `totalCents`,
    `availableCreditCents`, `excessCents`, `justification`, `forwardedAt`,
    `decisionDueAt`, `overdue`, and `returnReason` (text or null).
  - `POST /api/v1/approvals/:orderId/approve` has no body and answers
    `{ orderId, approvedAmountCents, validUntil, submission }`, where
    `submission` is the S2-07 result (`status`, `erpOrderNumber`, `reason`) or
    null while the automatic send is not wired.
  - `POST /api/v1/approvals/:orderId/refuse` with `{ reason }` and
    `POST /api/v1/orders/:id/cancel-blocked` with `{ reason }` answer
    `{ orderId, status }`.
  - The order's `approval` is `{ decision, validUntil, decisionDueAt,
decisionReason }` or null, with `decision` null while pending.
- Dates come as absolute ISO strings (`parseAbsolute`) and are shown in the
  `America/Recife` time zone: "09/12" for deadlines and "05/12, 16:00" for the
  approval validity. The web never computes business days: the API sends the
  deadline and the overdue flag.
- Texts typed by people (justification, refusal reason, return reason) are shown
  as React text, never as HTML.
- Justification and reasons are trimmed and must have 10 to 500 characters; the
  web checks it before calling, and the API checks again.
- The approve dialog shows the order total and "válido por 24 h", with no amount
  field. The answer becomes a toast: sent with the ERP number, a send error, a
  return to the queue with the reason, or only "approved" while the automatic
  send is not wired.
- Dialogs use the Base UI `Dialog`, which keeps the focus inside and closes on
  Esc.
- The queue follows the S2-01 `DataTable`: values on the right, the excess in
  the error color, overdue rows marked "Atrasado".
- Wiring for whoever merges last: the order page passes `ForwardForm` and
  `CancelOrderButton` in `blockedActions`, and renders `ApprovalNotice` next to
  the send block for `AWAITING_FINANCE`, `REFUSED`, and `SEND_ERROR`. The
  S2-06 order schema gains the `approval` field from
  `orderApprovalSchema` of this feature, read in the page.

## Non-Goals

Blocking the order, the automatic send, and the 24 h and snapshot checks
(S2-07); cancelling a draft (S2-06); notifications; finance dashboard.
