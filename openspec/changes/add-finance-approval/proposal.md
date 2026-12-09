## Why

Today the finance team only checks an order blocked by credit when the seller
asks, by WhatsApp or email, with no record. S2-08 gives the blocked order a way
out: the seller forwards it with a justification, finance decides in a queue
within 3 business days, and an approved order goes to the ERP by itself.

## What Changes

- New feature `finance-approval`: the `forward`, `cancel-blocked`, `approvals`,
  `approve`, and `refuse` calls, with Zod for every answer.
- "Encaminhar ao financeiro" and "Cancelar pedido" for the `blockedActions`
  slot of the S2-07 send block, and a notice with the approval state for the
  order page (awaiting finance, refused with the reason, approval validity).
- The `/aprovacoes` screen for `FINANCE`: the queue with the decision deadline,
  overdue orders and the excess highlighted, and the approve and refuse dialogs.
- `/aprovacoes` becomes ready in the route map, so finance sees "Aprovações" in
  the menu.
- The web follows the contract the API change confirmed in its pull request:
  the queue is a plain list, and `approve` answers with the S2-07 send result.
- The order page of S2-06 shows the forward and cancel actions and the approval
  notice, now that S2-06 and S2-07 are in `develop`.
- The detail panel of "Meus pedidos" gets an "Abrir pedido" link for blocked,
  send-error, and refused orders, so the seller can come back to those actions.

## Capabilities

### New Capabilities

- `finance-approval`: forwarding a credit-blocked order to finance, the finance
  queue and decision, and cancelling a blocked or refused order.

### Modified Capabilities

- `my-orders`: the order detail panel offers "Abrir pedido" for some statuses.

## Impact

- Web only. Calls the API change `add-finance-approval`, which must be merged
  before this change.
- The feature imports only `src/shared`. The order page, which lives in
  `src/app`, composes the feature with the send block of S2-07 and reads the
  `approval` field of the order (see design).
