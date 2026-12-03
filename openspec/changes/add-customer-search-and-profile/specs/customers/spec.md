## Purpose

Lets sellers, sales managers, and finance find a customer and read the
customer's profile, available credit, and overdue receivables before starting
an order, which only an active customer may have.

## ADDED Requirements

### Requirement: Search suggestions

The search SHALL request customers only when the text has at least 2
characters, 300 ms after the last change, with one request per pause. It SHALL
show each suggestion with the legal name, code, CNPJ, city and state, and
status, and SHALL let people move through the suggestions with the arrow keys,
choose one with Enter, and close the list with Escape or Tab. While the list is
open, the keyboard SHALL NOT reach content hidden from assistive technology.
Choosing a suggestion SHALL open that customer's profile.

#### Scenario: Suggestions after a pause

- **WHEN** a person types `mara` and stops typing for 300 ms
- **THEN** Construtora Maracatu appears among the suggestions

#### Scenario: Fewer than 2 characters

- **WHEN** a person types one character and waits 300 ms
- **THEN** no request is made and no suggestion appears

#### Scenario: One request per pause

- **WHEN** a person types `maracatu` quickly and then pauses
- **THEN** exactly one search request is made, for `maracatu`

#### Scenario: Keyboard only

- **WHEN** suggestions are shown and the person presses ArrowDown and Enter
- **THEN** the profile of the highlighted customer opens

#### Scenario: Escape closes the list

- **WHEN** suggestions are shown and the person presses Escape
- **THEN** the suggestion list closes

#### Scenario: Tab closes the list

- **WHEN** suggestions are shown and the person presses Tab
- **THEN** the suggestion list closes and no element hidden from assistive technology remains

### Requirement: Search outcomes

When the search returns no customer, the screen SHALL show "Nenhum cliente
encontrado na sua carteira" to a seller and "Nenhum cliente encontrado" to a
sales manager or finance user. When the request fails, the screen SHALL show
"Não foi possível buscar agora. Tente de novo." with a "Tentar de novo" button
that repeats the search. The search screen SHALL show the "Atualizado em"
badge.

#### Scenario: Empty result for a seller

- **WHEN** a seller's search returns no customer
- **THEN** the screen shows "Nenhum cliente encontrado na sua carteira"

#### Scenario: Empty result for a sales manager

- **WHEN** a sales manager's search returns no customer
- **THEN** the screen shows "Nenhum cliente encontrado"

#### Scenario: Failed search

- **WHEN** the search request answers `503`
- **THEN** the screen shows "Não foi possível buscar agora. Tente de novo." and "Tentar de novo"

#### Scenario: Retry

- **WHEN** the search failed and the person activates "Tentar de novo" while the API answers again
- **THEN** the suggestions appear

#### Scenario: Last sync badge on the search

- **WHEN** the search screen opens and the last synchronization is known
- **THEN** the screen shows "Atualizado em" with that date and time in Recife

### Requirement: Search kept while the session lasts

Coming back to `/clientes` (the browser's back, the "Clientes" link, or the
menu) SHALL show the field with the last search text and its results again, a
usability improvement beyond the card. The text SHALL live only in the app's
memory: reloading the page SHALL start with an empty search, and nothing SHALL be
written to session storage, local storage, or the address. Ending the session
(signing out, or a session that expired) SHALL erase it.

#### Scenario: Back with the search

- **WHEN** a person searches "mara", opens Construtora Maracatu, and goes back to `/clientes`
- **THEN** the field shows "mara" and Construtora Maracatu is among the suggestions again

#### Scenario: Reload starts empty

- **WHEN** a person searched "mara" and reloads the page
- **THEN** the search field is empty, and "mara" is in neither session storage, local storage, nor the address

#### Scenario: Signing out erases the search

- **WHEN** a person searched "mara" and signs out, or the session expires
- **THEN** the remembered search is erased

### Requirement: Customer profile header

The profile SHALL start with a "Clientes" link back to `/clientes`. The page
title SHALL be the legal name, with the customer status next to it as a dot
and a word ("Ativo", "Bloqueado", or "Inativo"), and below it one line with
code · segment · city/state. A "Dados do ERP" panel SHALL list the CNPJ, city and
state, segment, and seller, each label beside its value. The seller SHALL be
shown by name, or by code when the API sends no name. The "Atualizado em" badge
SHALL be shown with the available credit. On a wide screen the credit,
breakdown, and receivables SHALL be the main column and "Dados do ERP" a side
panel; at 390 px they SHALL stack without horizontal scroll.

#### Scenario: Header data

- **WHEN** the profile of Construtora Maracatu opens
- **THEN** the title is "Construtora Maracatu Ltda" with the status "Ativo" next to it, the line below reads "C0001 · Construção · Recife/PE", and "Dados do ERP" shows the CNPJ, "Recife/PE", the segment, and the seller's name

#### Scenario: Back to the customers

- **WHEN** a person activates the "Clientes" link at the top of the profile
- **THEN** the customer search opens at `/clientes`

#### Scenario: Seller without a name

- **WHEN** the API sends the seller with code `V11` and no name
- **THEN** the screen shows `V11` as the seller

#### Scenario: Last sync badge on the profile

- **WHEN** the profile opens and the last synchronization is known
- **THEN** the screen shows "Atualizado em" with that date and time in Recife, with the available credit

### Requirement: Available credit

The profile SHALL show the available credit returned by the API in reais in
the color field, without computing it (RN-01). A negative available credit
SHALL show the minus sign and a red "Acima do limite" tag below the color
field, keeping the color field navy so its text keeps WCAG AA contrast.

Below the value, the color field SHALL read "disponível de R$ <credit limit>"
and SHALL show a meter of the limit already used, the credit limit minus the
available credit, both as the API returns them; the screen computes only this
proportion and never the available credit itself (RN-01). The meter SHALL
expose its value to assistive technology ("R$ <used> usados de R$ <limit>").
With a negative available credit the meter SHALL be full, in the error tone,
and say "acima do limite".

#### Scenario: Limit and meter

- **WHEN** the API returns a limit of 5,000,000 cents and an available credit of 2,200,000 cents
- **THEN** the color field reads "disponível de R$ 50.000,00" and the meter shows R$ 28.000,00 used of R$ 50.000,00

#### Scenario: Meter above the limit

- **WHEN** the API returns a limit of 5,000,000 cents and an available credit of -150,000 cents
- **THEN** the meter is full, in the error tone, and says R$ 51.500,00 used, above the limit

#### Scenario: Available credit

- **WHEN** the API returns an available credit of 2,200,000 cents
- **THEN** the color field shows "R$ 22.000,00"

#### Scenario: Negative available credit

- **WHEN** the API returns an available credit of -150,000 cents
- **THEN** the color field shows "-R$ 1.500,00" and the "Acima do limite" tag appears

#### Scenario: Positive credit has no warning

- **WHEN** the API returns a positive available credit
- **THEN** the "Acima do limite" tag does not appear

### Requirement: Credit breakdown

Next to the color field, the profile SHALL show, in reais aligned to the
right, the lines "Limite de crédito", "Não pagos", "dos quais vencido",
"Pedidos enviados sem título", and "Pedidos aprovados ou enviando". "Não pagos"
SHALL be the API's unpaid amount, which already includes overdue receivables,
and "dos quais vencido", right below it, SHALL be the API's overdue total, as
information only. Every value SHALL come from the API unchanged; the screen
SHALL NOT add, subtract, or split amounts (RN-01; PM decision, 2026-12-02).

#### Scenario: Breakdown of the example

- **WHEN** the API returns a limit of 5,000,000 cents, unpaid 1,500,000, overdue total 300,000, sent without receivable 500,000, approved or sending 800,000, and available 2,200,000
- **THEN** the screen shows "Limite de crédito R$ 50.000,00", "Não pagos R$ 15.000,00", "dos quais vencido R$ 3.000,00", "Pedidos enviados sem título R$ 5.000,00", "Pedidos aprovados ou enviando R$ 8.000,00", and the color field "R$ 22.000,00"

#### Scenario: Nothing overdue

- **WHEN** the API returns an overdue total of 0
- **THEN** the screen shows "dos quais vencido R$ 0,00"

### Requirement: Overdue receivables

The profile SHALL list the overdue receivables the API returns, in the API's
order, with number and installment, amount in reais aligned to the right, due
date as `dd/mm/aaaa`, source ("ERP" or "planilha"), and days overdue. Without
overdue receivables, the profile SHALL show the single sentence "Nenhum título
vencido. O cliente está em dia."

#### Scenario: Overdue receivable

- **WHEN** the API returns receivable 4471, installment 2/3, of 300,000 cents, due on 2026-11-20, 11 days overdue
- **THEN** the screen shows "4471", "2/3", "R$ 3.000,00", "20/11/2026", and "11 dias"

#### Scenario: No overdue receivables

- **WHEN** the API returns no overdue receivable
- **THEN** the screen shows "Nenhum título vencido. O cliente está em dia."

#### Scenario: Overdue table on a phone

- **WHEN** the profile is shown below 1024 px
- **THEN** the overdue table drops the installment, due date, and source columns, the source ("ERP" or "planilha") appears as a small tag and the due date as a line under each receivable number, and the table fits the screen at 390 px

#### Scenario: Overdue table on a wide screen

- **WHEN** the profile is shown from 1024 px
- **THEN** the overdue table shows the "Parcela", "Vencimento", and "Origem" columns, and nothing under the receivable number

#### Scenario: Source of each overdue receivable

- **WHEN** the API returns an overdue receivable from the spreadsheet and one from the ERP
- **THEN** their rows show "planilha" and "ERP"

### Requirement: Spreadsheet receivables

Each receivable SHALL appear once on the profile, in the list the API puts it
in (PM decision, 2026-12-02). When the API returns spreadsheet receivables that
are not overdue, the profile SHALL show the "Títulos antigos" section with
number, amount in reais aligned to the right, due date, status as a word
("Pago", "Em aberto", "Vencido", or "Estornado"), and the "fonte: planilha"
tag on each row (RN-21). Without them, the section SHALL NOT appear.

The source sentence SHALL be "fonte: planilha, exportada em dd/mm/aaaa" with
the API's export date, or "fonte: planilha · data da exportação a confirmar"
when the API has none. It SHALL appear in the "Títulos antigos" section; when
that section is not shown and an overdue receivable comes from the
spreadsheet, it SHALL appear with the overdue receivables; when the customer
has no spreadsheet receivable, it SHALL NOT appear.

#### Scenario: Old receivables on a phone

- **WHEN** the profile is shown below 1024 px
- **THEN** the "Títulos antigos" table drops the due date and "fonte: planilha" tag columns, the due date appears as a line under each receivable number, the sentence "fonte: planilha, exportada em …" stays above it, and the table fits the screen at 390 px

#### Scenario: Old receivables

- **WHEN** the API returns spreadsheet receivable 3001, paid, of 120,000 cents, due on 2025-06-30, and the export date 2026-11-06
- **THEN** the "Títulos antigos" section shows "3001", "R$ 1.200,00", "30/06/2025", "Pago", and "fonte: planilha", and the sentence "fonte: planilha, exportada em 06/11/2026"

#### Scenario: Export date unknown

- **WHEN** the API returns spreadsheet receivables and no export date
- **THEN** the sentence is "fonte: planilha · data da exportação a confirmar"

#### Scenario: Only overdue spreadsheet receivables

- **WHEN** the API returns no spreadsheet receivable apart and an overdue receivable from the spreadsheet
- **THEN** the "Títulos antigos" section does not appear and the sentence "fonte: planilha, exportada em 06/11/2026" appears with the overdue receivables

#### Scenario: No spreadsheet receivable

- **WHEN** the API returns no spreadsheet receivable in either list
- **THEN** neither the "Títulos antigos" section nor the source sentence appears

### Requirement: New order

The "Novo pedido" button SHALL start a new order for an active customer (RN-02),
leading to `/pedidos/novo?cliente=<code>`. For a customer that is not active,
the profile SHALL show one notice in the error tone, titled "Este cliente não
pode comprar agora", reading "Está bloqueado no ERP." or "Está inativo no ERP.",
followed by "Fale com o financeiro." for a seller or sales manager and not for
finance; the button SHALL be disabled with the reason next to it. A finance
user SHALL NOT see the button. An active customer SHALL have no notice.

#### Scenario: Active customer

- **WHEN** a seller opens an active customer's profile and activates "Novo pedido"
- **THEN** a new order starts for that customer code

#### Scenario: Blocked customer

- **WHEN** a seller opens a blocked customer's profile
- **THEN** the notice "Este cliente não pode comprar agora" reads "Está bloqueado no ERP. Fale com o financeiro.", "Novo pedido" is disabled with the reason, and activating it starts nothing

#### Scenario: Inactive customer

- **WHEN** a sales manager opens an inactive customer's profile
- **THEN** the notice reads "Está inativo no ERP. Fale com o financeiro." and "Novo pedido" is disabled with the reason

#### Scenario: Notice for finance

- **WHEN** a finance user opens a blocked customer's profile
- **THEN** the notice reads "Está bloqueado no ERP." without "Fale com o financeiro."

#### Scenario: Finance

- **WHEN** a finance user opens an active customer's profile
- **THEN** the "Novo pedido" button is not shown

### Requirement: Profile not found

When the API answers `404`, the profile SHALL show "Cliente não encontrado"
with a link back to the search, the same for any reason the API had.

#### Scenario: Not found

- **WHEN** the profile request answers `404`
- **THEN** the screen shows "Cliente não encontrado" and a link to `/clientes`

### Requirement: Browser tab title

The portal's browser tab SHALL read "DistriLux" (not part of the S2-05 card).

#### Scenario: Tab title

- **WHEN** any page of the portal opens
- **THEN** the browser tab reads "DistriLux"

### Requirement: Money and calendar dates

Integer cents SHALL be shown in reais with the Brazilian format and the minus
sign before the currency, and calendar dates from the API (`YYYY-MM-DD`) SHALL
be shown as `dd/mm/aaaa` without any time zone shift.

#### Scenario: Reais

- **WHEN** the amounts are 2,200,000, 0, and -150,000 cents
- **THEN** they are shown as "R$ 22.000,00", "R$ 0,00", and "-R$ 1.500,00"

#### Scenario: Calendar date

- **WHEN** the date is `2026-11-20`
- **THEN** it is shown as "20/11/2026" in any time zone
