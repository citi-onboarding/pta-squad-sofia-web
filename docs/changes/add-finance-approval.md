---
change_id: add-finance-approval
date: 2026-12-05
status: in-progress
owners: []
tags: [finance-approval, orders]
related_adrs: []
openspec_change: openspec/changes/add-finance-approval/
---

# Finance approval of credit-blocked orders (web)

## Objective

Give the order blocked by credit a recorded way out: the seller forwards it with
a justification, finance decides in a queue, and the seller sees the decision.

## Change made

New feature `finance-approval` with the calls `forward`, `cancel-blocked`,
`approvals`, `approve`, and `refuse`, each validated with Zod. Its components:

- `ForwardForm` and `CancelOrderButton`, made for the `blockedActions` slot of
  the S2-07 send block;
- `ApprovalNotice`, the approval state next to the send block;
- `ApprovalQueue`, with `ApproveDialog` and `RefuseDialog` on the Base UI
  `Dialog`.

The `/aprovacoes` page is ready in the route map and shows the queue to
`FINANCE`.

The web never computes business days: the API sends `decisionDueAt` and
`overdue`. Dates are parsed with `parseAbsolute` and shown in `America/Recife`.
Approve sends no body, so no amount ever leaves the web.

## Resulting behavior

- Finance sees "Aprovações" in the menu. The queue shows the customer, seller,
  total, available credit, excess in red, "Decidir até", "Atrasado" on overdue
  orders, the return reason, and the justification.
- Approve asks "Aprovar o pedido de R$ X, válido por 24 h" with no amount field.
  The send result becomes a toast, and the queue reloads.
- Refuse asks for a reason of 10 to 500 characters. The order leaves the queue.
- Another role opening `/aprovacoes` gets the no-access page, with no menu item.
- In the send block, the seller forwards with a justification of 10 to 500
  characters and sees "Aguardando financeiro"; once the page reloads the
  order, the notice adds "· decisão esperada até <data>".
  The seller sees the refusal reason with "Cancelar pedido", and the approval
  validity after a send error.

## Impact

Web only. The feature imports only `src/shared`.

The order page now shows the forward and cancel actions (in the `blockedActions`
slot of the send block) and the finance notice. The detail panel of "Meus
pedidos" links to the order page for blocked, send-error, and refused orders.
The API contract the web reads is in the OpenSpec design: the queue is a plain
list, and `approve` answers with the S2-07 send result (`status`,
`erpOrderNumber`, `reason`). A server error on `approve` is shown as "could not
be confirmed" and the queue reloads, because the API commits the approval
before it sends.

## Validations executed

- `pnpm verify`: 1154 tests passed, OpenSpec valid.
- `pnpm test:coverage`: 96.56% of lines in all files.
- `pnpm build`: passed.
- `pnpm test:e2e`: 111 passed, 6 skipped, with axe on the queue and the
  dialogs.
- `openspec validate add-finance-approval --strict`: valid.

## Related artifacts

- [Proposal](../../openspec/changes/add-finance-approval/proposal.md)
- [Design](../../openspec/changes/add-finance-approval/design.md)
- [Spec](../../openspec/changes/add-finance-approval/specs/finance-approval/spec.md)
- [Tasks](../../openspec/changes/add-finance-approval/tasks.md)
- API change `add-finance-approval` in `pta-squad-sofia-api`.

## Usage

Sign in as finance and open `/aprovacoes`. To wire the seller side on the order
page:

- pass `<ForwardForm>` and `<CancelOrderButton>` in `blockedActions` of
  `SendPanel`;
- render `<ApprovalNotice status approval cancelAction>` next to it, with the
  order's `approval` read through `orderApprovalSchema`.

## Implementation notes

- No ADR: the change follows the feature, query, and dialog patterns already in
  place. The Base UI `Dialog` is the one the card names.
- Whoever merges last between S2-06, S2-07, and S2-08 does the order page
  wiring above (task 3.3).
- The toast is also a `dialog` in the accessibility tree, so tests find the
  decision dialogs by name.
