---
change_id: add-admin-run-screens
date: 2026-12-10
status: in-progress
owners: ["Giovanna Reis"]
tags: [admin, historical-load, erp-sync]
related_adrs: []
openspec_change: openspec/changes/add-admin-run-screens/
---

# Administrator screens for the historical load and the ERP synchronization

## Objective

Give the administrator the report of the historical load (US-012) and the record
of the synchronization and job runs.

## Change made

Screen drawings, agreed before the code:

```text
Carga do histórico                          Sincronização com o ERP
[description]                               ÚLTIMA RODADA QUE DEU CERTO: dd/mm hh:mm
Última carga em dd/mm/aaaa às hh:mm. …      Sincronização com o ERP
(Arquivo ▾) (Destino ▾)                     [description]
Mostrando as 500 primeiras de N linhas      Histórico de rodadas   (Só falhas)
────────────────────────────────────        QUANDO      RODADA    RESULTADO     SITUAÇÃO
[doc] titulos.csv                 ● Confere dd/mm hh:mm Títulos   N lidos ·     ● OK
LIDAS | CARREGADAS | DESCARTADAS | PENDENTES até hh:mm            M gravados    ● Falhou · erro
        N corrigidas                        Jobs
Motivos: motivo ................... N       QUANDO      RODADA    ORIGEM        SITUAÇÃO
Linhas:  motivo / linha N   Ver linha original
           coluna: valor           Fechar
▸ Correções e descartes (regras no titulos.csv)

Início
NOME · 10 de dezembro
────────────────────────────────────
Precisa de você   (!) Sincronização com falha ........ [Ver]
      2           (db) Pendências da carga ........... [Ver]
    itens             N linhas para conferir em 3 arquivos.
────────────────────        ────────────────────
CARGA DO HISTÓRICO          SINCRONIZAÇÃO COM O ERP
Última em dd/mm, hh:mm →    Última que deu certo: dd/mm hh:mm →
```

## Resulting behavior

- The administrator home is "Início": "Precisa de você" lists a failed
  synchronization and the pending rows of the load, or "Tudo em dia.", followed
  by two shortcuts.
- "Carga do histórico" shows, per file, the read, loaded, corrected, discarded,
  and pending counts, the reasons grouped, the rows with their original content,
  and filters by file and destination. A load that never ran shows the command.
- "Sincronização com o ERP" lists the synchronization runs and the job runs,
  with a "Só falhas" filter.
- Both screens are `ADMIN` only. The administrator menu is "Início", "Carga do
  histórico", and "Sincronização com o ERP"; on a phone they are the tabs
  "Início", "Carga", and "ERP".
- The logo of the layout leads home for every role.

## Impact

Consumes `GET /api/v1/admin/history-load` and `GET /api/v1/admin/sync-runs`.

## Validations executed

- `pnpm format:check`, `pnpm verify` (2673 tests), `pnpm build`: passed.
- `pnpm test:coverage`: 97.68% of lines.
- Whole Playwright suite in `mcr.microsoft.com/playwright:v1.65.1-noble`: 331
  passed, 6 skipped (they need the real API).
- `openspec validate add-admin-run-screens --strict`: passed.

## Related artifacts

- [Proposal](../../openspec/changes/add-admin-run-screens/proposal.md)
- [Design](../../openspec/changes/add-admin-run-screens/design.md)
- [Tasks](../../openspec/changes/add-admin-run-screens/tasks.md)
- ADR: Not applicable

## Usage

Sign in as the administrator.

## Implementation notes

- Decision of the task owner after the manual test: tabs and "Início" for the
  administrator, and the logo as a link. The route map got two optional menu
  fields, `tabLabel` and `roles`; other roles keep their menus and tabs.

- The load stores reasons and rules in English; the portal translates them and
  shows an unknown one as received.
- The errors of the runs are recorded in English too; the portal translates
  every format the API writes, on the runs page and the home.
- The home warns when the latest finished run of any data kind failed.
- The API sends at most 500 rows, 50 synchronization runs, and 20 runs of each
  job, and the screens say so. The cut per job replaces the card's "last 50"
  (review of the API pull request): a job that runs every 5 minutes hid the
  others.
- The load page says when the last run did not succeed. Today the load command
  writes in one transaction, so this is not reachable: a failed load leaves the
  previous report.
- The original row is stored as `jsonb`, which does not keep the column order.
