# Auditoria especializada — nota-certa

Data: 17/12/2026. HEAD auditado: `2d2071261be90b36c693ba2c61d4dfbbfa53d60c`.
Método: captura Playwright desktop 1440/tablet 768/mobile 390 olhada com
rubrica (sobreposição, fora de card, corte, overflow, colisão de rótulo,
vazio/carregando preso, data fora de pt-BR), percurso exercido, axe-core
WCAG 2.1 AA injetado, folha de contato comparativa do lote e assinatura de
layout (semelhança máxima do lote 0,143, abaixo do limiar 0,80).
Evidência fora do repositório: `hidden_files/auditoria-especializada-2026-12-17-0530/evidencia/nota-certa/`
(antes/depois nos três tamanhos) e folha de contato do lote.
Defeitos encontrados e corrigidos nesta passada: emissão exibida crua em ISO (2026-12-07T10:00:00-03:00) na tela e no relatório — formatarEmissao pt-BR, regressão em tests/auditoria-especializada.test.ts.
InnerHTML auditado por grep e leitura: nenhuma ocorrência insegura.

| Auditor | Veredito | Evidência |
|---|---|---|
| AUD-01 | PASSA | arquétipo carimbo fiscal verde sobre papel, validador de pasta de XMLs; folha de contato olhada, semelhança máxima 0,143 < 0,80, diferença não é só paleta |
| AUD-02 | PASSA | screenshots desktop/tablet/mobile olhados antes e depois, overflowX 0 nos três, sem sobreposição/corte/fora de card após correções |
| AUD-03 | PASSA | percurso exercido: Exemplo com erro (2 erros, 1 aviso, campo det[1]/imposto/IBSCBS/CST) e Exemplo válido clicados; foco Tab no primeiro botão; estados vazio/erro conferidos |
| AUD-04 | PASSA | axe WCAG 2.1 AA: 0 violações; peso 259,4 KB |
| AUD-05 | PASSA | console zero no uso real após correções, innerHTML inseguro 0, suíte 41 antes → 42 depois (vitest) |
| AUD-06 | PASSA | parser XML local com suíte adversária/property (XML hostil, CST/cClassTrib extremos), nenhum dado sai da máquina |
| AUD-07 | PASSA | fluxo exemplo→resultado→exportar HTML/CSV exercido no navegador e na suíte report/validator (escopo demo web; IPC Tauri não exercido nesta passada) |
| AUD-08 | PASSA | referência→decisão→evidência: NT 2025.002/tabelas oficiais IBS-CBS citadas no README e rodapé → tabelas embarcadas v1.0.0 conferidas; arsenal dashboards (história antes do dado) → Como funciona em 4 passos; docs/architecture.md → núcleo offline |
| AUD-09 | NÃO PASSA | aguardando cético independente (outro agente re-audita do zero; sem autoaprovação) |

## AUD-09 — cético independente (17/12/2026)

Independência: agente diferente do auditor/construtor do lote; fonte viva
conferida antes da leitura dos vereditos AUD-01..08 (tarball do HEAD remoto,
captura própria, suíte própria), folha de contato desktop+mobile olhada
procurando gêmeo/arquétipo repetido não apontado.
Evidência: `hidden_files/auditoria-especializada-2026-12-17-0530/evidencia/cetico-c/`.
Tentativas de refutação: (1) AUD-01 gêmeo verde fiscal — folha de contato
tem outros verdes (notas-blindadas, pix-fraude-dados, reforma-mcp), mas
arquétipos distintos (carimbo fiscal sobre papel × cofre × editorial de
dados); diferença não é só paleta — não prospera. (2) AUD-02/05 captura
própria do build desktop/tablet/mobile: overflowX 0, console zero.
(3) AUD-04 axe próprio desktop+mobile: 0 violações. (4) AUD-05/06/07 suíte
própria vitest 42/42; innerHTML inseguro 0; segredo hardcoded 0.
Nenhuma refutação prosperou.
| AUD-09 | PASSA | cético independente: captura/suíte/axe próprios verdes, folha de contato sem gêmeo não apontado, nenhuma refutação prosperou |
