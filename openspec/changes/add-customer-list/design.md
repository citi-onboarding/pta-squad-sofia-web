## Context

`CustomerSearch` (combobox) is shared by `/clientes` and `/pedidos/novo`. Only `/clientes` gets the list.

## Decisions

- A new `CustomerList` component renders under the search, fed by `customerListQueryOptions(client)` (key `["customers","list"]`, no `q`, no silent retry). It is a plain list of buttons, not part of the combobox.
- `CustomersPage` follows the typed text (from the search memory and `onTextChange`) and shows the list only while the trimmed text has fewer than 2 characters; from 2 on, the combobox suggestions are the search result, as before. The list is not requested while a search is on screen.
- Zod: `customerListSchema = { items, total: int >= 0 }`. The search schema stays `{ items }`.
- The count is singular for 1 ("1 cliente").
- Initials: first letter of the first two words of the legal name, upper case.
- Rows use `onSelect(code)` like the search; the app layer navigates.

## Risks

- Seller and manager see the same screen; only the subtitle differs, because the API decides the scope.
