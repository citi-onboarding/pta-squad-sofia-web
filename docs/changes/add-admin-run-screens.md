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

Pending implementation.

## Impact

Consumes `GET /api/v1/admin/history-load` and `GET /api/v1/admin/sync-runs`.

## Validations executed

Pending implementation.

## Related artifacts

- [Proposal](../../openspec/changes/add-admin-run-screens/proposal.md)
- [Design](../../openspec/changes/add-admin-run-screens/design.md)
- [Tasks](../../openspec/changes/add-admin-run-screens/tasks.md)
- ADR: Not applicable

## Usage

Sign in as the administrator.

## Implementation notes

Pending implementation.
