## ADDED Requirements

### Requirement: Send button

The send block SHALL show "Enviar ao ERP" for a draft. On click it SHALL call
`submit` with the order's version, show "Enviando ao ERP…", and accept no other
click until the answer arrives.

#### Scenario: Button

- **WHEN** the seller clicks "Enviar ao ERP"
- **THEN** the button shows "Enviando ao ERP…" and a second click sends nothing

### Requirement: One state per answer

The block SHALL show, for each answer of `submit`: the ERP number and a success
toast for `SENT_TO_ERP`; the price confirmation for `PRICE_CHANGED`; the reason
for an inactive customer; the available credit, total, and excess for
`CREDIT_BLOCKED`; "Nada foi enviado" when the ERP could not be checked; the
reason and "Editar pedido" for `REJECTED_BY_ERP`; "Tentar de novo" for
`SEND_ERROR`; and "O pedido mudou; recarregue" for an old version.

#### Scenario: Sent

- **WHEN** the API answers `SENT_TO_ERP` with number 70412
- **THEN** the block shows "Enviado ao ERP" and "nº 70412"

#### Scenario: Price changed

- **WHEN** the API answers 409 `PRICE_CHANGED`
- **THEN** the block shows each item's old and new price and the new total, and "Confirmar e enviar" sends with the new version

#### Scenario: Credit blocked

- **WHEN** the API answers `CREDIT_BLOCKED`
- **THEN** the block shows the available credit, total, and excess, "Editar pedido", "Enviar de novo", and the `blockedActions` slot

#### Scenario: Send error

- **WHEN** the API answers `SEND_ERROR`
- **THEN** the block shows the message and "Tentar de novo", which calls `retry`

#### Scenario: Rejected by the ERP

- **WHEN** the API answers `REJECTED_BY_ERP`
- **THEN** the block shows the reason and "Editar pedido", which calls `edit`

#### Scenario: ERP not checked

- **WHEN** the API answers 503
- **THEN** the block says nothing was sent and the order keeps its status

### Requirement: Keyboard

The price confirmation SHALL work with the keyboard alone.

#### Scenario: Confirm by keyboard

- **WHEN** the seller reaches "Confirmar e enviar" with Tab and presses Enter
- **THEN** the order is sent with the new version
