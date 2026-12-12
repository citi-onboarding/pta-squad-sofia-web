## Context

See `proposal.md` - Why. Today `/` renders one provisional page for the
seller, the sales manager, and finance (title "Portal de pedidos", a sentence
per role, and the API status), and the administrator's "Início" of S3-09. The
customers at risk already have a screen (`/clientes-em-risco`, S3-07) fed by
`GET /api/v1/risk/customers`, which answers only the seller's portfolio and
already sorts by priority: `HIGH` before `MEDIUM`, needing contact first, then
the longest in `HIGH`. The work is split in three parallel sessions: the
seller's section (`customer-risk` feature), the home per role (`src/app`), and
this specification with the e2e and the documentation.

## Goals / Non-Goals

**Goals:**

- One home per role, decided in `src/app` from the signed-in role.
- The seller's section reuses the S3-07 endpoint and query, filtered for
  display only.
- The fixed texts below are the contract between the three sessions and the
  tests.

**Non-Goals:**

- No API change, no new query parameter, no new cache key shape beyond what the
  feature already uses.
- No contact recording on the home.

## Decisions

### Reuse the S3-07 list instead of a new endpoint

The section reads the same `GET /api/v1/risk/customers` and keeps the first 5
`HIGH` items in the order received. Alternatives: a `?band=HIGH&limit=5` query
or a summary endpoint. Rejected because the card is web only and today's
portfolios are small; the API order is already the business priority, so the
browser does not re-sort. Trade-off: the seller downloads the whole list
(`MEDIUM` included) to show 5; acceptable at current sizes, and the same cache
entry serves `/clientes-em-risco`, so "Ver todos" opens without a new request.

### The section belongs to `customer-risk`; the page per role to `src/app`

The home is routing and composition, which `AGENTS.md` keeps in `src/app`; the
risk section is a `customer-risk` component fed by injected data. Rejected: a
`home` feature that imports `customer-risk` and `blocked-orders` - a feature
must not import another feature.

### Finance is redirected, not given a page

Finance's only work at sign-in is the approval queue, so `/` replaces the
address with `/aprovacoes` (a replace, so "Back" does not bounce). Rejected: a
finance home that repeats the queue, which would duplicate S2-08.

### The API status leaves the home

Each section already shows its own failure with "Tentar de novo"; a global
"API online" says nothing actionable and spends one request per visit. The
`api-connectivity` requirement for the home is removed; the address and
no-secrets rules stay.

### Each customer is one link to the profile

Requested by the user during the build of part 1: the whole card opens
`/clientes/:code`, so the seller acts on the customer in one step. A single link
per card, with nothing interactive inside it, keeps one tab stop per customer
and avoids nested links; recording a contact stays on `/clientes-em-risco`. The
card also carries the last purchase, the 12-month revenue, and the date of
entry in high risk, so the seller can prioritize without opening it. Rejected:
a "Abrir cliente" button inside the card (two targets for the same action).

### Fixed texts (contract between sessions)

| Where                        | Text                                             |
| ---------------------------- | ------------------------------------------------ |
| Home title (seller, manager) | "Início"                                         |
| Seller's section heading     | "Clientes em risco"                              |
| Link to the full list        | "Ver todos" → `/clientes-em-risco`               |
| Highlight                    | "Risco alto sem contato há mais de 5 dias úteis" |
| Not calculated               | "O risco ainda não foi calculado."               |
| Empty                        | "Nenhum cliente da sua carteira em risco alto."  |
| Error action                 | "Tentar de novo"                                 |
| Manager's card               | "Pedidos bloqueados por crédito"                 |

## Risks / Trade-offs

- [The three parts are written in parallel against texts, not code] → the
  texts above are fixed; the e2e of this change run only after the merge, in
  the integration session.
- [A large portfolio makes the list heavy] → the page shows 5; a server-side
  limit can come later without changing the spec.
- [The API order changes] → the spec says "the order the API sends"; a change
  in priority is an API decision and needs no web change.

## Migration Plan

Web only. Deploy the static build; roll back by redeploying the previous
build. No data migration.
