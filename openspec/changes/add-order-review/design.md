## Context

The API reads the order in the background after the triage and answers the
proposal with lines already decided by code: product, quantity, unit, ERP
price, review reason and alerts as codes. The confirmation takes one decision
per line, in order: `keep`, `remove`, or `set` with a product code and a
quantity. Prototype: `triResultado`, sample `ped`.

## Decisions

- **Where.** `OrderReview` lives in `src/features/triage`. `TriageResult`
  renders the slot `renderOrderReview` only for an order whose customer is
  known and in the portfolio. The `/triagem` page builds the slot: it passes
  the `ProductSearch` of `orders` as `renderProductChooser` and navigates to
  `/pedidos/:id` after the confirmation. Features do not import each other.
- **Waiting.** While the proposal is `EXTRACTING`, the block reads it again
  every 2 s ("Lendo os itens do pedido…"). `FAILED` shows "Tentar de novo",
  which calls the extraction route. A 404 means the proposal does not exist
  yet (an order triaged before the API change) and offers the same action.
- **Line states.** Each line starts as `keep` when it has no review reason and
  is not a sum to confirm, and as pending otherwise. "Conferir" turns a sum to
  confirm into `set` with its product and quantity, since the API refuses
  `keep` on an unconfirmed sum. A line for review turns into `set` only through
  the product search. "Remover" turns any line into `remove`. The badge counts
  the pending lines.
- **Total after a decision.** The product search answers only a code and a
  quantity, never a price, so the screen cannot compute a new total. Once a
  line is removed or given another product, the total read is replaced by "O
  total é calculado com o preço do ERP ao criar o rascunho."; the draft shows
  the real total. A line given another product shows only "Escolhido: <code> ·
  <quantity>", without the product and price read before.
- **Locked button.** Locked while a line is pending, every line is removed,
  the proposal has the `CUSTOMER_NOT_ACTIVE` alert, or the customer is outside
  the portfolio. The server checks all of it again.
- **Texts.** Review reasons: `NO_MATCH` "sem correspondência",
  `INACTIVE_PRODUCT` "produto inativo", `DIFFERENT_UNIT` "unidade diferente",
  `ROLL_NOT_CLOSED` "não fecha rolo de 100 m", `QUANTITY_INVALID` "quantidade
  não lida". Line alert `PRICE_DIFFERS`: "O preço do PDF é diferente do ERP; o
  pedido usa o preço do ERP". Proposal alerts: `CUSTOMER_NOT_ACTIVE` "Cliente
  bloqueado ou inativo: o pedido não pode ser criado.",
  `ABOVE_AVAILABLE_CREDIT` "O total passa do crédito disponível do cliente.",
  `OVERDUE_RECEIVABLES` "O cliente tem títulos vencidos.", `TOO_MANY_ITEMS`
  "Mais de 50 itens: o pedido aceita até 50."
- **Plain text.** Excerpts, texts and observations come from the model and are
  rendered as React text.

## Risks

- The product search of `orders` asks for a quantity and answers "Incluir";
  on this screen it sets the product and the quantity of the line.
