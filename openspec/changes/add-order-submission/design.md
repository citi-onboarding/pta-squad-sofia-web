## Context

The API change `add-order-submission` answers `submit` and `retry` with the
order's status and, for some outcomes, the credit numbers or the reason. A new
price answers 409 with `code: "PRICE_CHANGED"`. The S2-06 order page does not
exist in the web yet.

## Decisions

- The API calls live in `api/`, with Zod in `types/`. Their timeout is 60 s,
  because a send checks the customer in the ERP and may wait for another send
  of the same customer.
- `readSendFailure` turns an `ApiError` into one of: price changed, customer
  blocked (422), ERP not checked (503), order changed (409), or unexpected.
- `SendPanel` receives the order's id, status, and version, an `onEdited`
  callback for the page to open `/pedidos/:id/editar`, and the `blockedActions`
  slot. It never imports another feature.
- The panel keeps the last answer, so the credit numbers stay visible until the
  page reloads the order.

## Non-Goals

The S2-08 forward and cancel actions, and wiring the panel into the order page.
