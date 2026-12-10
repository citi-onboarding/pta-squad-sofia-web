## Why

Sellers retype every purchase order that arrives as a PDF or a photo (US-019).
The API (`add-order-proposal`) now turns a document the triage calls an order
into a proposed order. The seller or the sales manager needs to review it next
to the original, fix the lines the code marked, and create the order draft in
one click.

## What Changes

- The `triage` feature gains the calls `GET /api/v1/order-proposals/:id`,
  `POST /api/v1/order-proposals/:id/extraction` and
  `POST /api/v1/order-proposals/:id/confirm`, with Zod for every answer.
- New block `OrderReview`, shown under the triage result of an order with its
  customer: the customer, the document's observation (read only), the proposal
  alerts, "Itens lidos" with the excerpt "No documento: …", product, quantity,
  unit and ERP price of each line, the review reason, the "N para revisar"
  badge, and the total.
- Each line can be checked ("Conferir"), removed, or, when it is for review,
  given a product and a quantity through the product search of the orders
  feature, which the `/triagem` page passes in.
- "Criar rascunho e abrir o pedido" stays locked while a line is for review or
  the customer cannot buy, sends one decision per line once, and opens the new
  draft. A confirmed proposal shows "Rascunho criado" with the link.
- Every failure shows the Portuguese text of the API's error code.

## Capabilities

### Modified Capabilities

- `triage`: the order proposal of a document triaged as an order.

## Impact

- Web only. Calls the routes of the API change `add-order-proposal`.
- The feature imports only `src/shared`; the `/triagem` page puts the review,
  the product search of `orders` and the navigation together.
