## ADDED Requirements

### Requirement: Customer list on opening

The customers screen SHALL, when opened with no search text, list the customers the API returns for `GET /api/v1/customers` without `q`, in the API order (up to 50, by name). It SHALL show the subtitle "Sua carteira tem N clientes." to a seller and "Todos os clientes, de todas as carteiras (N)." to a sales manager or finance user, N being the `total` the API returns ("1 cliente" when N is 1). When `total` is larger than the rows shown, it SHALL also show "Mostrando X de N. Refine a busca." with X the rows shown.

#### Scenario: Seller opens the screen

- **WHEN** a seller opens `/clientes` and the API returns 2 customers with `total` 2
- **THEN** both customers are listed and the subtitle reads "Sua carteira tem 2 clientes."

#### Scenario: Manager opens the screen

- **WHEN** a sales manager opens `/clientes` and the API returns `total` 120
- **THEN** the subtitle reads "Todos os clientes, de todas as carteiras (120)."

#### Scenario: More customers than rows

- **WHEN** the API returns 50 customers and `total` 120
- **THEN** the screen shows "Mostrando 50 de 120. Refine a busca."

### Requirement: Customer row

Each row SHALL show the initials of the legal name in a square, the legal name, the line `código · cidade/UF`, the situation only when it is not `ATIVO`, and an arrow. Choosing a row SHALL open that customer's profile. The list SHALL NOT show available credit or filter chips.

#### Scenario: Active customer

- **WHEN** a customer with status `ATIVO` is listed
- **THEN** its row shows no situation

#### Scenario: Blocked customer

- **WHEN** a customer with status `BLOQUEADO` is listed
- **THEN** its row shows "Bloqueado"

#### Scenario: Open the profile

- **WHEN** a person chooses a row
- **THEN** the profile of that customer opens

### Requirement: List and search together

With 2 or more characters in the search, the screen SHALL show the search result and not request the list; when the text is cleared, it SHALL show the list again. The last search SHALL still be remembered while the session lasts.

#### Scenario: Typing hides the list

- **WHEN** a person types `mara`
- **THEN** the search suggestions appear and the list is not shown

#### Scenario: Clearing brings the list back

- **WHEN** the person clears the text
- **THEN** the list is shown again

### Requirement: List states

While the list loads, the screen SHALL show a loading state. When the request fails, it SHALL show "Não foi possível carregar os clientes. Tente de novo." with a "Tentar de novo" button that repeats the request. When the API returns no customer, it SHALL show "Nenhum cliente encontrado" ("Nenhum cliente encontrado na sua carteira" to a seller). The screen SHALL not scroll sideways at 390 px.

#### Scenario: Loading

- **WHEN** the list is being requested
- **THEN** a loading state is shown

#### Scenario: Error and retry

- **WHEN** the request fails and the person chooses "Tentar de novo"
- **THEN** the request is repeated and, if it works, the list is shown

#### Scenario: Empty list

- **WHEN** the API returns no customers
- **THEN** the screen shows "Nenhum cliente encontrado"

#### Scenario: Answer outside the contract

- **WHEN** the API answers without `total`
- **THEN** the screen shows the error state, not the list
