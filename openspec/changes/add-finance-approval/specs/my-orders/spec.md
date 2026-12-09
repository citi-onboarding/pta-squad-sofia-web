## ADDED Requirements

### Requirement: Open the order from its detail

The order detail panel SHALL offer "Abrir pedido" for an order that is blocked by
credit, in a send error, or refused by finance. It SHALL take the seller to the
order page, where the seller can forward, cancel, or send the order again. The
panel SHALL NOT offer it for any other status, and it stays read-only.

#### Scenario: Blocked, send error, or refused

- **WHEN** the seller opens the detail of an order blocked by credit, in a send error, or refused
- **THEN** the panel offers "Abrir pedido", and it leads to the page of that order

#### Scenario: Any other status

- **WHEN** the seller opens the detail of an order that is a draft, awaiting finance, sent to the ERP, invoiced, or cancelled
- **THEN** the panel does not offer "Abrir pedido"
