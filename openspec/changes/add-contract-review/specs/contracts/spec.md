## Purpose

Lets the sales manager review each contract the triage proposes, next to its PDF, and save or discard it, so that contracts reach the list without typing dates by hand.

## ADDED Requirements

### Requirement: Contracts waiting for review

On `/contratos`, above the contracts list, the portal SHALL show a section titled "Para conferir" with the proposals of `GET /api/v1/contract-proposals`, sorted by upload time, oldest first, whatever order the API sends. Each proposal SHALL show its file name, its contract number (or "Sem número"), its customer name (or its code when the name is missing or blank, or "Sem cliente" when there is no customer), who sent it with the role ("Vendedor" or "Gerente comercial") and the upload day as `dd/mm/aaaa` in Recife, its state, its warnings, and a link "Conferir" to `/contratos/conferir/<documentId>`. The states SHALL read: `EXTRACTING` "Lendo o contrato", `READY` "Pronto para conferir", `FAILED` "Leitura falhou". The warnings SHALL read: `NO_CUSTOMER` "Sem cliente", `DUPLICATE_CONTRACT` "Contrato já salvo", `DUPLICATE_AMENDMENT` "Aditivo já salvo", `WAITING_FOR_CONTRACT` "Aditivo aguardando o contrato", `MISSING_FIELDS` "Campos a preencher", `TERM_DISAGREES` "Fim e prazo em meses não batem". With no proposal the section SHALL say "Nenhum contrato para conferir." When the queue cannot be read, the section SHALL say "Não foi possível carregar os contratos para conferir." with "Tentar de novo", and the contracts list SHALL still be shown.

#### Scenario: Oldest upload first

- **WHEN** the API returns a proposal uploaded on 08/12/2026 before one uploaded on 05/12/2026
- **THEN** the one of 05/12/2026 is shown first

#### Scenario: A proposal with its warnings

- **WHEN** the queue has `contrato-surubim.pdf`, number `CF-2025-016`, no customer, sent by the seller Ana Souza, with the warnings `NO_CUSTOMER` and `WAITING_FOR_CONTRACT`
- **THEN** it shows "contrato-surubim.pdf", "CF-2025-016", "Sem cliente", "Ana Souza · Vendedor", "Sem cliente" and "Aditivo aguardando o contrato" as warnings, and a link "Conferir" to `/contratos/conferir/<its documentId>`

#### Scenario: Nothing to review

- **WHEN** the queue is empty
- **THEN** the section says "Nenhum contrato para conferir." and the contracts list is shown below

#### Scenario: Queue unavailable

- **WHEN** the queue answers with a server error
- **THEN** the section offers "Tentar de novo" and the contracts list is still shown

### Requirement: Review a proposal next to its PDF

`/contratos/conferir/:documentId` SHALL show the title "Conferir contrato", the file name, the original document from `GET /api/v1/documents/:id/file` and, next to it on wide screens and above it on narrow ones, the proposal of `GET /api/v1/contract-proposals/:documentId`. The customer SHALL be read only, as its name and code, or "Sem cliente", with a link "Trocar cliente" to `/triagem?documento=<documentId>`. Each extracted item SHALL be a section whose heading, "Contrato <number>" or "Aditivo nº <amendmentNumber> do contrato <number>" (with "sem número" where a value is missing), sits above its box with the section line, never inside the box's border. Each group SHALL have editable fields filled with the API value: "Número do contrato", "Número do aditivo" (amendments only), "Início" (contracts only), "Fim", "Prazo em meses", "Assinado em", "Aviso prévio (dias)", "Renovação automática" (Sim/Não/Não informado), "Condição de pagamento" and "Volume mínimo mensal (R$)". Below each field the portal SHALL show, as plain text, "No documento: <text>" and "Trecho: <excerpt>" when the API sends them, and "Não encontrado no documento" when the field has no value from the document. An amendment field the API marks as inherited SHALL say "Vem do contrato". Each group SHALL show "Fim da vigência" and "Data limite de aviso" from the API's computed conditions, as `dd/mm/aaaa`, or "A calcular" when absent; the portal SHALL NOT compute them. The page SHALL show the API's observations and, for `TERM_DISAGREES`, "O fim escrito e o prazo em meses não batem; vale o fim escrito.", and for `EXCERPT_NOT_FOUND`, "Um campo foi deixado em branco porque o trecho não estava no documento.". Text that comes from the document SHALL be rendered as text, never as markup.

#### Scenario: Fields with the document's text

- **WHEN** the proposal of CF-2026-005 has the start `2026-03-01` written "1º de março de 2026" in the excerpt "vigência a partir de 1º de março de 2026", and the API computed the end `2027-02-28` and the deadline `2026-12-30`
- **THEN** "Início" holds 2026-03-01, below it "No documento: 1º de março de 2026" and "Trecho: vigência a partir de 1º de março de 2026" are shown, and the group shows "Fim da vigência 28/02/2027" and "Data limite de aviso 30/12/2026"

#### Scenario: Customer read only

- **WHEN** the proposal's customer is "Serviços Elétricos Palmares Ltda" with code C0107
- **THEN** the customer is shown as text, there is no field to type a customer, and "Trocar cliente" leads to `/triagem?documento=<documentId>`

#### Scenario: Changing the customer

- **WHEN** the save answers `409 proposal_customer_missing`, and the manager follows "Trocar cliente", chooses a customer on `/triagem` and returns by "Conferir contrato"
- **THEN** the review shows the chosen customer and "Salvar" saves

#### Scenario: Warning the portal does not know

- **WHEN** the proposal or a queue item carries a warning code the portal does not know
- **THEN** the review and the queue still show, with the known warnings, and the unknown one is left out

#### Scenario: Excerpt with markup

- **WHEN** an excerpt contains `<img src=x onerror=alert(1)>`
- **THEN** that text is shown literally and no image element is created

#### Scenario: Amendment with inherited conditions

- **WHEN** the second item is the first amendment of CF-2025-016 and the API marks `noticeDays` as inherited
- **THEN** the group is titled "Aditivo nº 1 do contrato CF-2025-016", it has no "Início" field, and "Aviso prévio (dias)" says "Vem do contrato"

#### Scenario: Proposal still being read

- **WHEN** the proposal is `EXTRACTING`
- **THEN** the page says "Lendo o contrato. Isso pode levar alguns segundos." without the form, and asks the API again every 3 seconds until the state changes

#### Scenario: Reading takes too long

- **WHEN** the proposal is still `EXTRACTING` 2 minutes after the page started waiting
- **THEN** the page stops asking, says "A leitura está demorando. Tente de novo." with "Tentar de novo", which calls the read-again route and waits again for up to 2 minutes

#### Scenario: Leaving the page stops the waiting

- **WHEN** the manager leaves the review page while the proposal is `EXTRACTING`
- **THEN** the portal stops asking the API for that proposal

#### Scenario: Reading failed

- **WHEN** the proposal is `FAILED`
- **THEN** the page says "Não foi possível ler o contrato." and offers "Tentar de novo", which calls the read-again route, and "Descartar"

#### Scenario: Already decided

- **WHEN** the proposal is `SAVED` or `DISCARDED`
- **THEN** the page says "Este contrato já foi salvo." or "Esta proposta foi descartada." with a link back to `/contratos`, and has no "Salvar" or "Descartar"

### Requirement: Save and discard a proposal

"Salvar" SHALL send `POST /api/v1/contract-proposals/:documentId/save` with `{ items }`: one item per extracted item, in the same order and of the same kind, with only the fields that have a value, never a customer. Dates SHALL be sent as `YYYY-MM-DD`, "Prazo em meses" as `durationMonths`, the volume as integer cents (RN-13) from a value in reais written as `1.234,56` or `1234`, and "Renovação automática" as a boolean when it is Sim or Não. A volume that is not a valid amount SHALL be refused in the field with "Use o formato 1.234,56." without calling the API. "Descartar" SHALL ask "Descartar este contrato? O PDF continua na triagem." with "Descartar" and "Voltar", and only on confirmation send `POST /api/v1/contract-proposals/:documentId/discard`. After a save the portal SHALL go to `/contratos` with "Contrato salvo." and the list and the queue read again; after a discard, to `/contratos` with "Contrato descartado.". The buttons SHALL be disabled while a call is in progress.

#### Scenario: Save the reviewed values

- **WHEN** the manager changes "Aviso prévio (dias)" of CF-2026-005 from 60 to 90 and saves
- **THEN** the body is `{ "items": [{ "kind": "CONTRACT", "number": "CF-2026-005", "startDate": "2026-03-01", "endDate": "2027-02-28", "noticeDays": 90, "autoRenewal": true, "minMonthlyVolumeCents": 1500000 }] }` with no customer, and the portal goes to `/contratos` showing "Contrato salvo."

#### Scenario: Empty field left out

- **WHEN** "Condição de pagamento" is empty
- **THEN** the item has no `paymentTerms` key

#### Scenario: Invalid volume

- **WHEN** "Volume mínimo mensal (R$)" holds "15.000,999"
- **THEN** the field says "Use o formato 1.234,56." and nothing is sent

#### Scenario: Discard after confirming

- **WHEN** the manager clicks "Descartar", then "Voltar", then "Descartar" and confirms
- **THEN** only the confirmed discard calls the API and the portal goes to `/contratos` showing "Contrato descartado."

### Requirement: Review errors by code

The portal SHALL show each error of the save, discard and read-again routes by its `code`, in Portuguese, on the review page, keeping the values typed:

- `proposal_not_found`: "Este documento não tem contrato para conferir."
- `proposal_not_pending`: "Este contrato já foi salvo ou descartado, ou ainda está sendo lido. Recarregue a página."
- `proposal_customer_missing`: "Escolha o cliente do documento antes de salvar." with "Trocar cliente"
- `proposal_incomplete`: "Preencha os campos obrigatórios." and each field named in `fields` says "Obrigatório."
- `proposal_items_mismatch`: "O contrato mudou desde que a página abriu. Recarregue a página."
- `contract_duplicate`: "Este contrato ou aditivo já está salvo."
- `base_contract_not_saved`: "O contrato <number> deste aditivo ainda não foi salvo."
- `contract_customer_mismatch`: "O contrato salvo é de outro cliente."
- `contract_invalid_dates`: "As datas ou o aviso prévio não são válidos."
- `contracts_unavailable`: "Não é possível salvar contratos agora. Tente mais tarde."
- `extraction_retry_limit`: "Este contrato atingiu o limite de leituras de hoje. Tente amanhã."
- `triage_unavailable`: "A leitura de documentos está indisponível agora. Tente mais tarde."
- any other `400`: "Algum valor não pode ser salvo. Confira os campos."
- any other error: "Não foi possível concluir agora. Tente de novo."

A save, discard or read-again error SHALL show its text in the page alert and in the failure message at the bottom of the screen, and focus and scroll SHALL move to the page alert; missing fields SHALL still be marked below each field. A `403` SHALL show the no-access page. A `proposal_not_found` on opening the page SHALL show "Este documento não tem contrato para conferir." with a link back to `/contratos`.

#### Scenario: Missing fields named by the API

- **WHEN** the save answers `422 proposal_incomplete` with `fields` `[{ "item": 0, "field": "startDate" }]`
- **THEN** the page says "Preencha os campos obrigatórios.", "Início" of the first group says "Obrigatório.", and the typed values stay

#### Scenario: Amendment without its contract

- **WHEN** the save answers `409 base_contract_not_saved` with `number` `CF-2025-016`
- **THEN** the page says "O contrato CF-2025-016 deste aditivo ainda não foi salvo."

#### Scenario: Contracts not available yet

- **WHEN** the save answers `503 contracts_unavailable`
- **THEN** the page says "Não é possível salvar contratos agora. Tente mais tarde." and the form stays filled

#### Scenario: Error seen where the manager is

- **WHEN** the save or the discard fails while the manager is at the end of the form
- **THEN** the error appears in the failure message at the bottom of the screen, and focus and scroll move to the page alert with the same text

#### Scenario: Every code has its text

- **WHEN** the save answers each code of the list
- **THEN** the page shows that code's Portuguese text, never the API's English detail

### Requirement: Triage notice on a contract

When the triage result on `/triagem` says the document is a contract (`CONTRACT`), the result block SHALL end with a notice, without changing the rest of the block: for a seller, "Encaminhado à gerente" (B8: the seller only learns the contract was forwarded); for the sales manager, a link "Conferir contrato" to `/contratos/conferir/<documentId>`. An order or another document SHALL show neither.

#### Scenario: Seller uploads a contract

- **WHEN** a seller's upload is triaged as `CONTRACT`
- **THEN** the result block says "Encaminhado à gerente" and has no "Conferir contrato" link

#### Scenario: Sales manager uploads a contract

- **WHEN** the sales manager's upload is triaged as `CONTRACT`
- **THEN** the result block has the link "Conferir contrato" to `/contratos/conferir/<documentId>` and does not say "Encaminhado à gerente"

#### Scenario: An order has no contract notice

- **WHEN** the upload is triaged as `ORDER`
- **THEN** the result block shows neither "Encaminhado à gerente" nor "Conferir contrato"

### Requirement: Review is for the sales manager only

The "Para conferir" section and `/contratos/conferir/:documentId` SHALL be offered only to the sales manager. A seller, finance or admin opening the review address SHALL see the no-access page and the portal SHALL NOT call the proposal, save or discard routes for them.

#### Scenario: Seller opens the review address

- **WHEN** a seller opens `/contratos/conferir/<documentId>`
- **THEN** the no-access page is shown and no `/api/v1/contract-proposals` call is made

#### Scenario: The API refuses the manager

- **WHEN** the proposal route answers `403`
- **THEN** the no-access page is shown
