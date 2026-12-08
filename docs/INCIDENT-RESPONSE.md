# Resposta a incidente — nota-certa (baseline A26)

Plano curto para quando uma vulnerabilidade ou incidente for encontrado
neste repositório. O projeto é um app desktop (Tauri) 100% offline —
sem servidor, sem conta, sem dado enviado a lugar nenhum. O plano é
proporcional a esse escopo.

## 1. Quem age

- **Mantenedor:** Manoel Victor Duarte (victorduarterabelo@gmail.com).
- Reportes chegam por GitHub Security Advisory ou pelo e-mail acima
  (ver `SECURITY.md` — resposta em até 5 dias úteis, correção em até 24 h
  para P0).

## 2. Como conter

| Situação | Contenção imediata |
|---|---|
| Segredo commitado por engano | Revogar/girar o segredo no provedor; remover do histórico com `git filter-repo` + force-push via API (nunca só `git revert`); Gitleaks + push protection bloqueiam a reentrada |
| Falha no parser (XXE, bypass de validação) | Corrigir o núcleo Rust com teste de regressão no teste adversário; publicar release com os instaladores corrigidos; avisar os usuários para não validar XML de origem desconhecida sem atualizar |
| Tabela oficial desatualizada/errada | Corrigir `src/data/tabelas-ibs-cbs.json`, subir a versão, rodar `npm run tabelas:checar` + testes; publicar release com a tabela corrigida |
| Dependência vulnerável (HIGH/CRITICAL) | Travar a versão no lockfile ou subir para a corrigida (`cargo audit` e `npm audit` bloqueiam o CI); se não houver fix, registrar exceção no THREAT-MODEL e monitorar o advisory |
| Instalador adulterado fora do GitHub | Os instaladores só saem do CI do repositório oficial; avisar os usuários para baixar só de lá e conferir o `SHA256SUMS.txt` do artefato do CI (os instaladores não são assinados — exceção D5 no THREAT-MODEL; o pipeline de assinatura está preparado — ver docs/ASSINATURA.md) |
| Relatório exportado com dado errado | O relatório é gerado localmente a partir dos XMLs do usuário — corrigir o validador e orientar a re-exportação; o app nunca modifica os XMLs originais |

## 3. Prazos

- **P0 (XXE explorável, bypass de validação, vazamento de segredo, RCE):** conter em até **24 h**.
- **P1 (HIGH/CRITICAL em dependência, tabela errada):** corrigir na próxima janela de trabalho.
- **P2 (demais):** próximo ciclo, com registro no THREAT-MODEL.

## 4. Como comunicar

- Usuários do app: release notes + `SECURITY.md` + issue no
  repositório (sem detalhar o exploit antes da correção).
- Quem reportou: resposta no canal do reporte (Advisory/e-mail), com
  crédito se desejar, após a correção (divulgação coordenada — ver
  `SECURITY.md`).
- Se houver dado de usuário envolvido (só no computador dele, nunca
  em servidor nosso), orientar o usuário sobre a re-exportação do
  relatório — não há base de dados nossa a notificar.

## 5. Como registrar

- Post-mortem curto no fim de `THREAT-MODEL.md`: o que aconteceu,
  o que foi feito, o que mudou para não repetir (e no teste
  adversário, `docs/TESTE-ADVERSARIO.md`). O CI tem que estar verde
  após a correção (A12) antes de qualquer declaração de resolvido.
