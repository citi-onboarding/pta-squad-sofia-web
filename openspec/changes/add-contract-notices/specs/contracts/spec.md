## ADDED Requirements

### Requirement: Contract notices for the manager

The portal SHALL show the sales manager a block titled "Avisos de contrato" with the contracts returned by `GET /api/v1/contracts/notices`, on her home and above the contracts list. Each notice SHALL show the customer name (or its code when there is no name), the contract number and the situation label the API sent ("Avisar até dd/mm/aaaa" or "Prazo de aviso vencido"), plus a "Marcar como tratado" button. The block SHALL have a "Ver contratos" link to `/contratos`. The block SHALL NOT be shown to seller, finance or admin, and the portal SHALL NOT call the notices endpoints for them.

#### Scenario: The manager sees the notices

- **WHEN** the manager opens her home and the API returns Ipojuca (overdue) and Sobral (due on 15/12/2026)
- **THEN** the block shows both customers with "Prazo de aviso vencido" and "Avisar até 15/12/2026", each with "Marcar como tratado"

#### Scenario: Other roles see nothing

- **WHEN** a seller, finance or admin user opens the home or the contracts route
- **THEN** no notice block is shown and the notices endpoint is not called

#### Scenario: Link to the contracts

- **WHEN** the manager looks at the block
- **THEN** it offers "Ver contratos", which goes to `/contratos`

### Requirement: Handling a notice

"Marcar como tratado" SHALL call `POST /api/v1/contracts/{id}/notice-handled`, and the notice SHALL leave the block once the API accepts it. The button SHALL be disabled while the call runs. If the API answers 409 `contract_notice_not_pending`, the portal SHALL show "Este aviso já foi tratado." and reload the notices. Any other failure SHALL show "Não foi possível marcar como tratado. Tente de novo." and keep the notice.

#### Scenario: Handling removes the notice

- **WHEN** the manager presses "Marcar como tratado" on the Ipojuca notice and the API accepts
- **THEN** the call goes to the contract's `notice-handled` route and the Ipojuca notice is gone while Sobral stays

#### Scenario: Notice already handled

- **WHEN** the API answers 409 `contract_notice_not_pending`
- **THEN** the block says "Este aviso já foi tratado." and shows the reloaded list

#### Scenario: Handling fails

- **WHEN** the call fails with a server error
- **THEN** the block shows "Não foi possível marcar como tratado. Tente de novo." and the notice stays

### Requirement: Notice states

The block SHALL show a loading state while the notices load, "Nenhum aviso de contrato pendente." when there are none, and, when loading fails, an error with "Tentar de novo" that asks again.

#### Scenario: No notices

- **WHEN** the API returns no items
- **THEN** the block shows "Nenhum aviso de contrato pendente."

#### Scenario: Load error and retry

- **WHEN** the first answer is a server error and the second is a list
- **THEN** the block shows an error with "Tentar de novo", and after pressing it shows the notices
