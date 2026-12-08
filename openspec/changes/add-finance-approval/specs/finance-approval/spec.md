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

#### Scenario: Approve and the send fails

- **WHEN** finance approves and the automatic send ends in a send error
- **THEN** the toast says the order was approved but the send failed, and the order leaves the queue

#### Scenario: Approve and the order returns to the queue

- **WHEN** finance approves and the send returns the order to the queue with a reason
- **THEN** the toast says the order was approved but came back to the queue, with the reason

#### Scenario: The approval cannot be confirmed

- **WHEN** the API answers a server error to the approval
- **THEN** the web says the approval could not be confirmed, closes the dialog, and reloads the queue

#### Scenario: Accessibility

- **WHEN** a dialog is open
- **THEN** axe finds no violation, the focus stays in the dialog, and Esc closes it

### Requirement: Actions and notice on the order page

The order page SHALL offer "Encaminhar ao financeiro" and "Cancelar pedido" for
a `CREDIT_BLOCKED` order, SHALL show the approval notice for an order awaiting
finance, refused, or in a send error after an approval, and SHALL reload the
order after each action.

#### Scenario: Blocked order

- **WHEN** a seller opens a credit-blocked order
- **THEN** the page offers "Encaminhar ao financeiro" and "Cancelar pedido" next to the credit notice

#### Scenario: Awaiting finance

- **WHEN** a seller opens an order awaiting finance
- **THEN** the page shows "Aguardando financeiro" with the decision deadline, and offers no action

#### Scenario: Refused

- **WHEN** a seller opens a refused order
- **THEN** the page shows the refusal reason and offers "Cancelar pedido"

#### Scenario: Forward from the page

- **WHEN** the seller forwards the blocked order with a justification
- **THEN** the page reloads the order and shows "Aguardando financeiro"

#### Scenario: Cancel from the page

- **WHEN** the seller cancels a blocked or refused order with a reason
- **THEN** the web says "Pedido cancelado." and takes the seller to "Meus pedidos"
