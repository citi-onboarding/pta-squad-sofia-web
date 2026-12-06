## ADDED Requirements

### Requirement: Forward a credit-blocked order

For a `CREDIT_BLOCKED` order, the send block SHALL offer "Encaminhar ao
financeiro". It SHALL ask for a justification of 10 to 500 characters, call
`forward`, show "Aguardando financeiro", and tell the page, which reloads the
order and shows the deadline from its `approval`.

#### Scenario: Forward with a justification

- **WHEN** the seller writes a justification and sends it
- **THEN** the web calls `forward` once, shows "Aguardando financeiro", and tells the page

#### Scenario: Short justification

- **WHEN** the seller sends a justification with fewer than 10 characters
- **THEN** the web shows the field error and calls nothing

#### Scenario: Forward fails

- **WHEN** the API refuses the forward
- **THEN** the web keeps the justification and says what happened

### Requirement: Approval state on the order

The order page SHALL show the approval state: "Aguardando financeiro · decisão
esperada até <data>" for `AWAITING_FINANCE`; "Recusado pelo financeiro:
<motivo>" with "Cancelar pedido" for `REFUSED`; and "Aprovação válida até
<data e hora>" for a `SEND_ERROR` of an approved order. Texts typed by people
SHALL be shown as text, never as HTML.

#### Scenario: Refused

- **WHEN** the order is `REFUSED` with a reason
- **THEN** the page shows "Recusado pelo financeiro: <motivo>" and the "Cancelar pedido" button

#### Scenario: Send error of an approved order

- **WHEN** an approved order is in `SEND_ERROR`
- **THEN** the page shows "Aprovação válida até 05/12, 16:00"

### Requirement: Cancel a blocked or refused order

"Cancelar pedido" SHALL ask for a reason of 10 to 500 characters and call
`cancel-blocked`. On success the page SHALL be told the order was cancelled.

#### Scenario: Cancel with a reason

- **WHEN** the seller confirms the cancellation with a reason
- **THEN** the web calls `cancel-blocked` once with the reason

### Requirement: Finance queue

`/aprovacoes` SHALL be open only to `FINANCE` and SHALL list the queue from the
API: customer, seller, total, available credit, excess, justification, and
"Decidir até <data>", with the values on the right, the excess in the error
color, overdue orders marked "Atrasado", and the return reason when the order
came back. Other roles SHALL not see "Aprovações" in the menu and SHALL see the
no-access page.

#### Scenario: Queue

- **WHEN** finance opens `/aprovacoes`
- **THEN** the table shows each order with the excess highlighted and overdue orders marked "Atrasado"

#### Scenario: Empty queue

- **WHEN** no order awaits finance
- **THEN** the page says there is nothing to decide

#### Scenario: Menu

- **WHEN** a seller is signed in
- **THEN** "Aprovações" is not in the menu and `/aprovacoes` shows the no-access page

### Requirement: Approve and refuse

Approve SHALL open a dialog with "Aprovar o pedido de R$ X, válido por 24 h",
without an amount field, and call `approve` with no body. The send result SHALL
appear in a toast. Refuse SHALL open a dialog that asks for a reason of 10 to
500 characters and calls `refuse`. After a decision the queue SHALL reload.
Dialogs SHALL keep the focus inside and close on Esc.

#### Scenario: Approve

- **WHEN** finance confirms the approval of an order of R$ 23.500,00
- **THEN** the web calls `approve` with no body and shows the send result in a toast

#### Scenario: Refuse

- **WHEN** finance refuses with a reason
- **THEN** the web calls `refuse` with the reason and the order leaves the queue

#### Scenario: Accessibility

- **WHEN** a dialog is open
- **THEN** axe finds no violation, the focus stays in the dialog, and Esc closes it
