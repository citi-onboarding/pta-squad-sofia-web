## Why

The seller sends an order to the ERP from the portal (S2-07). The API decides
the outcome; the web shows each one and offers the next step, so nobody
retypes the order in the ERP.

## What Changes

- New feature `order-send`: the `submit`, `retry`, and `edit` calls with Zod
  for every answer, including `PRICE_CHANGED`, and the send block with the
  button, the price confirmation, the credit block, the send error, and the ERP
  refusal.
- The block has a `blockedActions` slot where S2-08 puts "Encaminhar ao
  financeiro" and "Cancelar".
- The block goes into the S2-06 order page when that page exists; this change
  ships the feature and its tests.

## Capabilities

### New Capabilities

- `order-send`: sending an order to the ERP from the order page.

## Impact

- Web only. Calls `POST /api/v1/orders/:id/submit`, `/retry`, and `/edit`
  (API change `add-order-submission`).
- The feature imports only `src/shared`; the page in `src/app` wires it.
