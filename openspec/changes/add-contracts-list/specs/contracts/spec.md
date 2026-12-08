## Purpose

Lets the sales manager see every saved supply contract with its notice deadline and its situation for today, so that no notice deadline is missed.

## ADDED Requirements

### Requirement: Contracts list

The portal SHALL show on `/contratos` the title "Contratos", the sentence "Ordenados pela data limite de aviso. Data limite = fim da vigência − aviso prévio.", and a table of the contracts returned by `GET /api/v1/contracts`, in the order the API returns them (nearest notice deadline first, expired contracts last). Each row SHALL show the customer name (or its code when the API has no name or a blank one), the customer code, the contract number, the end of the current term, the notice period as "N dias", the notice deadline, and the situation. Dates SHALL be shown as `dd/mm/aaaa` and SHALL be the same calendar day the API sent, in any time zone. The portal SHALL NOT offer any way to create or edit a contract.

#### Scenario: The six sample contracts

- **WHEN** the manager opens `/contratos` and the API returns Ipojuca, Sobral, Palmares, Surubim, Belo Jardim and Maracatu in this order
- **THEN** the rows appear in this order, and the Palmares row shows "Serviços Elétricos Palmares Ltda", "C0107", "CF-2026-005", "28/02/2027", "60 dias", "30/12/2026" and "Avisar até 30/12/2026"

#### Scenario: Calendar days in another time zone

- **WHEN** the browser runs in a time zone west of Recife and the API sends the end `2027-02-28` and the deadline `2026-12-30`
- **THEN** the row shows "28/02/2027" and "30/12/2026"

#### Scenario: Customer without a name

- **WHEN** a contract comes with no customer name
- **THEN** the row shows the customer code in the customer's place

#### Scenario: Customer with a blank name

- **WHEN** a contract comes with a customer name made only of spaces
- **THEN** the row and the amendments panel show the customer code in the customer's place

#### Scenario: No way to register a contract

- **WHEN** the manager looks at the contracts screen
- **THEN** there is no button, link or form to create or edit a contract

### Requirement: Situation badge

Each situation SHALL be shown as a dot and the API's label, never by color alone, in these tones: `ON_TRACK` neutral, `NOTICE_DUE` attention (orange dot), `NOTICE_OVERDUE` and `EXPIRED` error (red), `AUTO_RENEWED` info (blue). A contract in `AUTO_RENEWED` SHALL also show "Novo período: dd/mm/aaaa a dd/mm/aaaa" with the current term. An unknown situation code SHALL show the API's label in the neutral tone, record the error once per code, and SHALL NOT hide the other rows. The recorded code SHALL be the API's code only when it is 1 to 40 capital letters or underscores; any other value SHALL be recorded as `invalid`, so text that is not a code never reaches the error report. Order status badges elsewhere in the portal SHALL keep their labels, tones and error recording unchanged.

#### Scenario: One badge per situation

- **WHEN** the list has one contract in each of the five situations
- **THEN** each row shows its label with the dot in the tone above: "Em dia" neutral, "Avisar até 30/12/2026" attention, "Prazo de aviso vencido" error, "Vencido" error, "Renovado automaticamente" info

#### Scenario: Automatically renewed

- **WHEN** Palmares comes as `AUTO_RENEWED` with the term 2027-03-01 to 2028-02-29 and the deadline 2027-12-31
- **THEN** the row shows "Renovado automaticamente", "Novo período: 01/03/2027 a 29/02/2028", the end "29/02/2028" and the deadline "31/12/2027"

#### Scenario: Unknown situation code

- **WHEN** a contract comes with a situation code the portal does not know and the label "Em análise"
- **THEN** the row shows "Em análise" in the neutral tone, the error is recorded once with that code, and the other rows are shown

#### Scenario: Situation code that is not a code

- **WHEN** a contract comes with the situation code "cliente 12.345.678/0001-90"
- **THEN** the error is recorded with the code `invalid`, never with that text

#### Scenario: Order statuses unchanged

- **WHEN** an order status badge shows any of the 11 order statuses or an unknown order status
- **THEN** its markup is the same as before this change

### Requirement: Amendments

A contract with amendments SHALL show "1 aditivo" or "N aditivos" under its number, as a control reachable by keyboard whose accessible name also names the contract. Activating it SHALL open a side panel titled "Aditivos do CF-…" with the customer name, listing each amendment as "Nº aditivo" (1º, 2º…) and "Assinado em" (`dd/mm/aaaa`, or "—" when the API has no date). The panel SHALL close with Esc or "Fechar" and return the focus to the control that opened it. A contract without amendments SHALL show nothing under its number.

#### Scenario: Surubim with its first amendment

- **WHEN** Surubim (CF-2025-016) comes with amendment 1 signed on 2026-11-03
- **THEN** "1 aditivo" appears under "CF-2025-016", and activating it opens "Aditivos do CF-2025-016" listing "1º" and "03/11/2026"

#### Scenario: Two amendments, one without a date

- **WHEN** a contract comes with amendment 1 signed on 2026-11-03 and amendment 2 without a date
- **THEN** "2 aditivos" appears, and the panel lists "1º" with "03/11/2026" and "2º" with "—"

#### Scenario: Closing with Esc

- **WHEN** the panel is open and the manager presses Esc
- **THEN** the panel closes and the focus returns to "1 aditivo"

#### Scenario: Contract without amendments

- **WHEN** Palmares comes with no amendment
- **THEN** nothing about amendments appears under "CF-2026-005"

### Requirement: List states

While the list loads the table SHALL show placeholder rows. With no contract the screen SHALL show "Nenhum contrato salvo" and "Os contratos entram pela triagem de documentos.". When the request fails or the answer is outside the agreed contract the screen SHALL show "Contratos indisponíveis", "Não foi possível carregar os contratos agora. Tente de novo." and a "Tentar de novo" button that asks again.

#### Scenario: Loading

- **WHEN** the list has not answered yet
- **THEN** the table is marked busy and shows placeholder rows

#### Scenario: Empty

- **WHEN** the API returns no contracts
- **THEN** the screen shows "Nenhum contrato salvo" and "Os contratos entram pela triagem de documentos."

#### Scenario: Error and retry

- **WHEN** the request fails, and the manager presses "Tentar de novo" after the API recovers
- **THEN** the error shows first, and then the list

#### Scenario: Answer outside the contract

- **WHEN** the API answers with a field of the wrong type
- **THEN** the screen shows the error state instead of a partial list

### Requirement: Access

Only `SALES_MANAGER` SHALL see "Contratos" in the menu and in the phone tab bar, placed before "Triagem", and open `/contratos`. `SELLER`, `FINANCE` and `ADMIN` SHALL NOT see the item and SHALL get the existing no-access state on `/contratos`, without the portal calling the contracts endpoint. A signed-out user SHALL get the existing sign-in flow.

#### Scenario: Manager menu

- **WHEN** the manager is signed in
- **THEN** the menu shows "Clientes", "Meus pedidos", "Contratos" and "Triagem", in this order, and "Contratos" opens the list

#### Scenario: Seller, finance and admin

- **WHEN** a seller, a finance user or an admin opens `/contratos`
- **THEN** "Contratos" is not in the menu, the screen shows the no-access state, and no request reaches `/api/v1/contracts`

#### Scenario: No session

- **WHEN** a signed-out user opens `/contratos`
- **THEN** the sign-in page is shown, and after signing in as the manager the list opens

### Requirement: Phone widths and accessibility

From 320 to 430 px wide, with and without phone emulation, the screen SHALL stay the device width (`innerWidth`, `visualViewport.width` and `clientWidth`), nothing SHALL scroll sideways, the number, end, notice period and deadline SHALL show under the customer while customer and situation stay as columns, and every tab label SHALL stay on one line. With five tabs each tab SHALL be as wide as its label plus an equal share of the rest, with the labels in the 11 px tab type; with four tabs or fewer the tab bar SHALL be unchanged. The screen, its states and the amendments panel SHALL have no automatically detectable accessibility violation (WCAG 2.1 A and AA), and everything SHALL work by keyboard.

A contract number such as "CF-2025-016" SHALL never break across lines, at its hyphens or anywhere else: not in the Número column, not in the line under the customer, and not in the title of the amendments panel. When the panel title does not fit on one line, it SHALL break between words ("Aditivos do" / "CF-2025-016").

#### Scenario: Phone widths

- **WHEN** the manager opens the list at each width from 320 to 430 px, with and without phone emulation
- **THEN** the three widths equal the device width, nothing scrolls sideways, the secondary data sits under the customer, and the five tab labels are each on one line

#### Scenario: Four tabs unchanged

- **WHEN** a seller (four tabs) uses the portal on a phone
- **THEN** the tabs keep equal widths and the 12 px label type

#### Scenario: Contract number on one line

- **WHEN** the manager opens the list and the "1 aditivo" panel of CF-2025-016 on a computer (1024, 1280 and 1440 px) or at each width from 320 to 430 px, with and without phone emulation
- **THEN** every contract number in the table and in the panel title sits on one line, and the title breaks, if it must, only between "Aditivos do" and the number

#### Scenario: Accessibility and keyboard

- **WHEN** the list, the empty state, the error state and the open panel are checked with axe, and the manager uses only the keyboard
- **THEN** there are no violations, and Tab reaches "1 aditivo", Enter opens the panel and Esc closes it
