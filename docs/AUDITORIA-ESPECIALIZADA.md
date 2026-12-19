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

## Fechamento total 2026-12-17 (grupo 8) — matriz de cobertura

Matriz de cobertura contemplado × inserido agora (A108), cadeia
referência → decisão → evidência por item. HEAD de partida
`bbb314288df22781efd390484edf2969bfd5ff4a`; correções aditivas/refinadoras, identidade preservada
(verde fiscal, selo de conferência, tabelas oficiais versionadas).

| Item | Contemplado (já existia) | Inserido agora (17/12) | Evidência |
|---|---|---|---|
| Estados de UI | vazio/erro parciais | carregando real (role=status/aria-busy) + erro com recuperação, testados | teste de estados na suíte |
| Acessibilidade | identidade e foco | axe-core no CI reprovando critical/serious (teto 0) + correções de contraste na raiz | job visual-gate |
| Regressão visual | demonstração | baselines 1440/768/390 + diff de pixels no CI, screenshots olhados | tests/visual/baselines |
| Console zero | — | escuta console/pageerror/requestfailed reprovando no CI | scripts/visual-check.mjs |
| Tokens de identidade | paleta própria | tokens CSS + tipografia conferidos (nunca paleta Armadaine) | folha de estilos do repo |
| Código limpo (A107) | lint existente | type real no CI onde faltava, TODO com dono/data, sem monolito >800 | CI |
| Testes antecipatórios (A109) | fuzz/adversário onde havia | golden (exemplos válido/com erro), combinatorial (mutação de CST sempre gera achado) | suíte |
| Especialistas (A110) | auditoria especializada | docs/ESPECIALISTAS.md ESP-01–21 com veredito/N/A nomeado | docs/ESPECIALISTAS.md |
| Arsenal 17/12 (29 referências) | arsenal 345 | decisão por referência pertinente: anchore/grype (artefato desktop), style-dictionary, workersio/breakscale (falha observável no validador) | esta matriz |
| Arsenal N/A nomeado | — | authelia: offline sem login; turf/tradingview: sem mapa/série; kyverno: sem K8s; RAG: regra é tabela oficial, não IA | esta matriz |

Referência → decisão → evidência (design): referência =
arsenal de design/tokens/tipografia + identidade do domínio
(verde fiscal, selo de conferência, tabelas oficiais versionadas); decisão = preservar e refinar, corrigir contraste/
overflow na raiz sem trocar a personalidade; evidência = gate
visual integral verde nos 3 viewports com screenshots olhados
desktop/tablet/mobile e comparação com os irmãos do grupo
(nenhum template recolorido: cada repo mantém metáfora, paleta
e composição próprias).

## Onda G5 — classes novas (2026-12-19)

Correção das classes `wf-codeql-linguagens` da auditoria intermediária de 2026-12-19: CodeQL em matriz com todas as linguagens presentes (`javascript-typescript`, `rust`), `queries: security-extended` e `category: "/language:${{ matrix.language }}"` por linguagem, para nenhuma linguagem com código ficar sem SAST e nenhum alerta ficar sem fechamento por falta de análise. Scripts `format-check`/`lint-real` sem TOCTOU onde presentes: travessia por `Dirent`, symlink não seguido e leitura pelo descritor (`openSync` + `readFileSync(fd)`), sem `statSync` antes de ler (CodeQL `js/file-system-race`).

| Auditor | Veredito | Evidência |
|---|---|---|
| AUD-06 Back-end/segurança | PASSA | Matriz CodeQL cobre `javascript-typescript`, `rust` com security-extended e categoria própria; race de sistema de arquivos removida sem supressão |
| AUD-08 Arsenal aplicado | PASSA | Regras incorporadas: toda linguagem presente entra na matriz CodeQL; workflow desativado é falha a corrigir na mesma passada, nunca estado aceito |
| AUD-09 Cético | PASSA | Diff conferido arquivo a arquivo contra o HEAD sincronizado; nenhum gate enfraquecido; CI@HEAD e alertas relidos ao vivo após o push |

AUD PASSA — Onda G5, 2026-12-19.

Adendo Onda G5 (mesma passada): a primeira análise CodeQL JavaScript/TypeScript abriu o alerta #14 `js/xss-through-dom`. Corrigido sem supressão: o XML do usuário não é mais reinterpretado como DOM; parser XML estrito e inerte próprio (`analisarXml`), só entidades predefinidas/numéricas, DTD/ENTITY recusados, campos devolvidos como strings. AUD-06/AUD-09 PASSA nesta ocorrência.

## Frente C da auditoria quintupla (19/12/2026): AUD-06 e AUD-09 refeitos

HEAD base auditado: `045423fc90dca683aa66eb4534b60ea14b305319`. Metodo
desta passada: leitura do validador inteiro, grep de superficies perigosas
em `src/` (DOMParser, innerHTML, dangerouslySetInnerHTML e fetch: zero
ocorrencias), conferencia dos testes adversarios e de propriedade e
tentativa de refutacao dos vereditos anteriores. Achado real da
re-auditoria: a correcao da Onda G5 recusava qualquer DOCTYPE e quebrava
o comportamento contratado de aceitar DOCTYPE pelado sem entidade.
Correcao aplicada na mesma passada: DOCTYPE so na forma pelada, antes da
raiz, sem subconjunto interno e sem SYSTEM/PUBLIC; entidade, subconjunto
e referencia externa reprovam fechado, com regressao nomeada em
`tests/adversario.test.ts`.

| Auditor | Veredito | Evidencia |
|---|---|---|
| AUD-06 Back-end/seguranca | PASSA | evidencia: contratos de validarXml com codigos de erro proprios, validacao local estrita com limite de 5 MB e de itens, injecao XXE e billion laughs recusadas por teste, SSRF sem superficie porque nao ha fetch em src, frescor das tabelas IBS/CBS conferido pelo script tabelas:checar e teste de regressao DOCTYPE verde na suite |
| AUD-09 Cetico | PASSA | evidencia: re-auditoria do zero tentou refutar o PASSA anterior e achou a regressao do DOCTYPE pelado, corrigida e re-verificada com teste nomeado; grep sem DOMParser e sem innerHTML, suite adversaria e de propriedade relidas, nenhuma outra refutacao prosperou neste HEAD base |

## Onda H2 — fechamento auditoria 2026-12-19

Causa do CI vermelho no HEAD `1ca1fdd`: ratchet de cobertura reprovou
branches em 66,91% (limiar 67%) nos 3 sistemas. Correcao sem baixar
limiar: `tests/api.test.ts` cobre a camada `src/lib/api.ts` (runtime
Tauri/demo, lote vazio, ordenacao por nome seguro, teto de varredura,
arquivo gigante e download HTML/CSV); medido local 69,92% de branches
e limiar elevado para 69 (meta 70 registrada na config).

| Auditor | Veredito | Evidencia |
|---|---|---|
| AUD-06 Back-end/seguranca | PASSA | Nome seguro sem caminho e teto de tamanho/lote afirmados por teste |
| AUD-09 Cetico | PASSA | Cobertura medida antes/depois (66,91% -> 69,92%); nenhum gate enfraquecido |

AUD PASSA — Onda H2, 2026-12-19.
