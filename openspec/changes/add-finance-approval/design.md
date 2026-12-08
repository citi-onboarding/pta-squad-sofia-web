## Context

The API change `add-finance-approval` defines forward, the queue, approve,
refuse, cancel-blocked, and the `approval` field of `GET /api/v1/orders/:id`.
The send block of S2-07 has a `blockedActions` slot shown only for
`CREDIT_BLOCKED`, and shows only the status badge for the other approval
states. The S2-06 order page and the S2-07 block are in `develop`: the order
page of `src/app` renders the block in the send area of the order screen.

## Decisions

- Contract read by the web (Zod, unknown fields ignored):
  - `POST /api/v1/orders/:id/forward` with `{ justification }` answers
    `{ orderId, status: "AWAITING_FINANCE" }`. The deadline comes in the
    order's `approval`, which the page reloads after the forward.
  - `GET /api/v1/approvals` answers a plain list, oldest request first, each
    with `orderId`, `customer { code, legalName }`, `seller { id, name }`,
    `totalCents`, `availableCreditCents`, `excessCents`, `justification`,
    `decisionDueAt`, `overdue`, and `returnReason` (text or null). There is no
    `forwardedAt` and no `{ items }` wrapper.
  - `POST /api/v1/approvals/:orderId/approve` has no body and answers the S2-07
    send result: `orderId`, `status`, `erpOrderNumber`, `erpTotalCents`,
    `credit`, `reason`, and `message`. The web reads `status`, `erpOrderNumber`,
    `reason`, and `message`. The approved amount and the validity are not in the
    answer: the dialog already says "válido por 24 h".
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
  field. The answer becomes a toast by its `status`: `SENT_TO_ERP` with the ERP
  number, `SEND_ERROR` or `REJECTED_BY_ERP` with the reason when there is one,
  `AWAITING_FINANCE` (the order returned to the queue) with the reason, and
  `CREDIT_BLOCKED`. Any other status only says the order was approved.
- A failed approval can still be recorded: the API commits the approval before
  the send, and an unexpected failure after the commit answers a server error.
  The web says it could not confirm the approval, and reloads the queue to show
  the truth. A `409` means the order is no longer in the queue.
- Dialogs use the Base UI `Dialog`, which keeps the focus inside and closes on
  Esc.
- The queue follows the S2-01 `DataTable`: values on the right, the excess in
  the error color, overdue rows marked "Atrasado".
- Wiring in the order page of `src/app`: the page passes `ForwardForm` and
  `CancelOrderButton` in `blockedActions` of the send block, and renders
  `ApprovalNotice` next to it for `AWAITING_FINANCE`, `REFUSED`, and
  `SEND_ERROR`. Features do not import each other, so the `orders` feature
  declares its own `approval` field (`decision`, `validUntil`, `decisionDueAt`,
  `decisionReason`, or null) in the order schema, and the page hands it to the
  notice. After a forward, a cancellation, or a send, the page reloads the order.
- The order page is where the send block lives. The detail of "Meus pedidos"
  stays read-only, but it offers an "Abrir pedido" link for the statuses with
  something to do there: `CREDIT_BLOCKED`, `SEND_ERROR`, and `REFUSED`. Without
  it the seller has no way back to the forward and cancel actions after leaving
  the page. The link only builds the address of the order page, so `my-orders`
  does not import another feature.
- After a cancellation from the page, the web says "Pedido cancelado." and goes
  to "Meus pedidos", because a cancelled order has nothing left to do.

## Non-Goals

Blocking the order, the automatic send, and the 24 h and snapshot checks
(S2-07); cancelling a draft (S2-06); notifications; finance dashboard.
