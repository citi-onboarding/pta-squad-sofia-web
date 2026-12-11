## MODIFIED Requirements

### Requirement: Home and reserved pages

The portal SHALL give each role its own home at `/`, and reserved pages for the
dashboard and the contracts. The home of the seller and of the sales manager
SHALL be titled "Início" and SHALL show the profile of the role; no home SHALL
show the state of the API. The seller's home SHALL show the customers of their
portfolio in high risk; the sales manager's home SHALL show the orders blocked
by credit; finance SHALL be taken from `/` to its approval queue at
`/aprovacoes`; the administrator's home SHALL be the "Início" with what needs
them and the two run screens.

#### Scenario: Seller's home

- **WHEN** a seller signs in from `/`
- **THEN** the page at `/` is titled "Início", shows the profile "Vendedor" and the section "Clientes em risco"

#### Scenario: Sales manager's home

- **WHEN** a sales manager signs in from `/`
- **THEN** the page at `/` is titled "Início" and shows "Pedidos bloqueados por crédito"

#### Scenario: Finance opens on the approvals

- **WHEN** a finance user signs in from `/`, or opens `/` while signed in
- **THEN** the address becomes `/aprovacoes` and the page titled "Aprovações" opens

#### Scenario: Administrator's home

- **WHEN** an administrator signs in from `/`
- **THEN** the page at `/` is the administrator's "Início"

#### Scenario: No API status on the home

- **WHEN** any role opens its home
- **THEN** neither "Portal de pedidos" nor "API online", "API fora do ar", or "Verificando API..." is shown

#### Scenario: Back to the home from a denied page

- **WHEN** a seller denied on `/painel` chooses "Voltar para a tela inicial"
- **THEN** the seller's "Início" opens

#### Scenario: Reserved pages

- **WHEN** an allowed role opens `/painel` or `/contratos`
- **THEN** the reserved page says that its contents are not available yet
