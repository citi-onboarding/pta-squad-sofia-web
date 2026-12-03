---
change_id: add-order-submission
date: 2026-12-03
status: in-progress
owners: [Luiz Fernando]
tags: [orders, erp]
related_adrs: []
openspec_change: openspec/changes/add-order-submission/
---

# Send block for orders

## Objective

Let the seller send an order to the ERP from the portal and see what happened.

## Change made

- Feature `src/features/order-send/`: `submitOrder`, `retryOrder`, `editOrder`,
  and `readSendFailure`, with Zod for every answer; `SendPanel` and its states
  (`PriceConfirmation`, `CreditBlocked`, `SendError`, `RejectedByErp`).
- Send calls get a 60-second timeout, since the API checks the customer in the
  ERP before sending.

## Resulting behavior

- "Enviar ao ERP" turns into "Enviando ao ERP…" and takes no second click.
- Sent: "Enviado ao ERP · nº" and a success toast.
- New price: old and new prices, the new total, and "Confirmar e enviar".
- Credit blocked: available credit, total, excess, "Editar pedido", "Enviar de
  novo", and the S2-08 slot.
- Send error: the message and "Tentar de novo". Refused by the ERP: the reason
  and "Editar pedido".
- Inactive customer, ERP not checked, or an old version: a message, and the
  order stays as it was.

## Impact

Web only. The block is not on a page yet: it goes into the S2-06 order page.

## Validations executed

- `pnpm verify` and `pnpm format:check`.
- `pnpm exec openspec validate add-order-submission --strict`.

## Related artifacts

- `openspec/changes/add-order-submission/`
- API change `add-order-submission` and ADR-0008 in `pta-squad-sofia-api`.

## Usage

`<SendPanel client={apiClient} order={{ id, status, contentVersion }}
onEdited={(id) => navigate(`/pedidos/${id}/editar`)} blockedActions={...} />`

## Implementation notes

The axe check and the end-to-end test run once the block is on the order page.
