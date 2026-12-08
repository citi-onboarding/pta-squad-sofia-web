---
change_id: add-contracts-list
date: 2026-12-08
status: in-progress
owners: []
tags: [contracts]
related_adrs: []
openspec_change: openspec/changes/add-contracts-list/
---

# Contracts list with notice deadlines (web)

## Objective

Give the sales manager the `/contratos` screen: every saved supply contract,
nearest notice deadline first, with the situation of each one for today, so
she no longer opens the PDFs to find until when she must give notice.

## Change made

New feature `contracts`:

- `api/list-contracts.ts` calls `GET /api/v1/contracts` through the injected
  `ApiClient` and validates the answer with Zod (`types/contract.ts`, the API
  item shape, not strict so later fields do not break the list).
- `queries/contracts-queries.ts` with the key `["contracts", "list"]` and no
  retry.
- `SituationBadge` maps the API's `situation.code` to a tone and shows the
  API's label. An unknown code is shown neutral and recorded once; a value that
  is not 1 to 40 capital letters or underscores is recorded as `invalid`.
- `ContractsTable` on the shared `DataTable`, and `AmendmentsDetail` on the
  Base UI `Drawer`. `customerLabel` gives the name, or the code when the name
  is missing or blank.

`src/app/routes/contracts-page.tsx` replaces the provisional page and owns the
error state and the open panel. `route-access.ts` adds "Contratos" to the
`SALES_MANAGER` menu, before "Triagem", with a file icon.

Shared code, both opt-in:

- `StatusBadge` takes either `status` (unchanged) or `display: { label, tone }`.
  With `display` it draws that label and tone, and does not look up the order
  map or record anything. The markup of the 11 order statuses and of unknown
  ones was rendered before and after and is identical.
- The phone tab bar, with five tabs, sizes each tab by its label plus an equal
  share and uses the new `tab-compact` type (Inter 600, 11 px). One to four
  tabs are unchanged. The token is in `DESIGN.md` and `globals.css`; the
  design-system section also lists the five situations and their tones.

## Resulting behavior

- The manager sees "Contratos" in the menu. The list keeps the API order and
  shows customer (name and code), number, end of the current term, "N dias" of
  notice, notice deadline and situation. Dates are the API's calendar days in
  any time zone.
- Situations are dot + word: "Em dia" neutral, "Avisar até dd/mm/aaaa" orange,
  "Prazo de aviso vencido" and "Vencido" red, "Renovado automaticamente" blue
  with "Novo período: dd/mm/aaaa a dd/mm/aaaa" under it.
- "1 aditivo" or "N aditivos" under the number opens "Aditivos do CF-…" with
  each amendment's number and signing date ("—" without one). Esc or "Fechar"
  closes it and gives the focus back.
- A contract number never breaks across lines. When the panel title does not
  fit, it breaks between "Aditivos do" and the number.
- Loading shows placeholder rows. Empty: "Nenhum contrato salvo" and "Os
  contratos entram pela triagem de documentos.". Error: "Contratos
  indisponíveis" with "Tentar de novo".
- Seller, finance and admin get no menu item and the no-access page on
  `/contratos`, with no call to the API.
- From 320 to 430 px the secondary columns go under the customer, nothing
  scrolls sideways, and the manager's five tabs keep every label on one line.

## Impact

Web only. Needs the API change `add-contract-deadlines` (`pta-squad-sofia-api`,
branch `feat/s3-03-contratos`, `05050b2`) deployed first; without it the screen
shows its error state. The feature imports only `src/shared`.

- The manager's phone tab bar now has five tabs at 11 px; the seller's four
  tabs and the finance two tabs are unchanged.
- `StatusBadge` callers are unchanged; the new option is used only by the
  contracts feature.
- No new environment variable, no secret, no personal data (contracts carry
  customer names and codes only).

## Validations executed

Run on 2026-12-08 with `ci-sim.sh` (outside the repository): a fresh `git
clone` of commit `5df97a2` without `.env`, in
`mcr.microsoft.com/playwright:v1.65.1-noble` with Node 22.23.5, `CI=true` and
the `ci.yml` variables.

| Step                                         | Result                                                                                                     |
| -------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `pnpm install --frozen-lockfile`             | exit 0                                                                                                     |
| `pnpm format:check`                          | "All matched files use Prettier code style!"                                                               |
| `pnpm verify`                                | "Test Files 96 passed (96)", "Tests 2041 passed (2041)"; OpenSpec "Totals: 13 passed, 0 failed (13 items)" |
| `pnpm build`                                 | "built in 3.05s"                                                                                           |
| `pnpm test:coverage`                         | "Tests 2041 passed (2041)"; 96.58% statements, 92.67% branches, 96.91% functions, 97.25% lines             |
| `pnpm exec openspec validate --all --strict` | "Totals: 13 passed, 0 failed (13 items)"                                                                   |
| `pnpm test:e2e`                              | "239 passed", "6 skipped" (`real-api.spec.ts`, real credentials only), no retries                          |

Every step exited with code 0.

After it, `306e840` (Red) and `d314166` (Green) keep the contract number on one
line in the amendments panel title. For them, on 2026-12-08: the feature and
page unit tests ("Tests 49 passed (49)"), `e2e/contracts.spec.ts` in the same
Linux image ("33 passed", no retries; 17 failed at the Red commit), and
`pnpm format:check` ("All matched files use Prettier code style!").

## Related artifacts

- [Proposal](../../openspec/changes/add-contracts-list/proposal.md)
- [Design](../../openspec/changes/add-contracts-list/design.md)
- [Spec](../../openspec/changes/add-contracts-list/specs/contracts/spec.md)
- [Tasks](../../openspec/changes/add-contracts-list/tasks.md)
- API change `add-contract-deadlines` in `pta-squad-sofia-api`.
- ADR: not applicable. The two shared options are local and reversible
  (opt-in, off by default), and no cross-cutting decision was made; the
  rationale is in the design.

## Usage

Sign in as a sales manager and open "Contratos" in the menu, or go to
`/contratos`. Contracts enter through document triage (S3-06); this screen only
reads them.

## Implementation notes

- An empty situation label is not guarded: the API builds it from a closed
  list of five codes, and the card defines no fallback text. The badge would
  show only the dot (see the design's risks).
- Situations are computed by the API on every read; the portal does not compute
  dates, deadlines or labels.
- `src/app/router.test.tsx` has two timing-sensitive tests from earlier work
  that can time out under load on Windows ("shows all 101 sellers", S2) or race
  the loading table ("keeps identical seller entries…", S2-08). Both pass alone
  and in the Linux run; they are outside this change.
