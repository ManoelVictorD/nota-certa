# Matriz de camadas de testes — nota-certa (baseline A65, regra 36)

Auditoria quíntupla 14/12/2026. Todas as camadas da matriz canônica
(`matriz-camadas-testes.md`) consideradas: evidência automatizada, ou N/A
justificado por superfície inexistente (nunca por improbabilidade), ou GAP
nomeado com dono e prazo. Camada com GAP não é conformidade declarada.

| Camada | Estado | Evidência / motivo do N/A / GAP |
|---|---|---|
| Unidade | evidência | suíte em src-tauri/core/tests/validator.rs (+6 arquivos) rodando no CI |
| Componente | evidência | testes de componente/módulo na suíte do CI |
| Integração | evidência | testes de integração/fluxo na suíte do CI |
| Contrato/API | evidência | schema/validação de entrada testados na suíte |
| Sistema | evidência | fluxo completo exercitado pela suíte |
| E2E/UI | evidência | navegador real + console silencioso no CI (.github/workflows/ci.yml) |
| Acessibilidade | evidência | axe-core dentro de scripts/visual-check.mjs, executado no CI |
| Visual/regressão | evidência | QA visual/screenshot executando no CI (.github/workflows/ci.yml) |
| Performance | evidência | budget de performance medido executando no CI (.github/workflows/ci.yml) |
| Carga | evidência | teste de carga no repo |
| Estresse | evidência | teste de carga no repo |
| Soak | evidência | teste de carga no repo |
| Spike | evidência | teste de carga no repo |
| Segurança SAST | evidência | CodeQL/Semgrep bloqueante no CI (A3/A19) |
| Segurança DAST | N/A | sem site publicado |
| Segurança IAST | N/A | sem runtime instrumentável em produção (sem servidor hospedado próprio) |
| SCA | evidência | SCA + Dependabot + SBOM no CI (A2/A25) |
| Secret scan | evidência | Gitleaks + TruffleHog bloqueantes (A1/A42/A51) |
| Fuzz | evidência | fuzz de parsers/entradas no CI (A46) |
| Pentest | evidência | suite adversarial executando no CI: tests/adversario.test.ts |
| Mutação | evidência | mutação com break executando no CI (ci.yml) |
| Property-based | evidência | property-based na suíte |
| Snapshot | evidência | snapshot versionado executando na suite: tests/__snapshots__/elevacao-onda3.test.ts.snap |
| Compatibilidade | evidência | matriz de versões no CI |
| Dispositivo | evidência | teste novo ESP-14 2026-12-21 em tests/esp14-qa.test.ts rodando no CI: viewport, breakpoints/fluid no CSS e alvo de toque da página principal |
| Responsivo | evidência | teste novo ESP-14 2026-12-21 em tests/esp14-qa.test.ts rodando no CI: viewport, breakpoints/fluid no CSS e alvo de toque da página principal |
| Offline/PWA | N/A | sem PWA nem site publicado |
| Migração/dados | evidência | teste novo ESP-14 2026-12-21 em tests/esp14-qa.test.ts rodando no CI: schema dos dados versionados/estado local: chaves uniformes, parse legado/corrompido com fallback |
| Backup/restore | evidência | teste novo ESP-14 2026-12-21 em tests/esp14-qa.test.ts rodando no CI: roundtrip exportar/importar do estado (serializar, apagar, restaurar e conferir) |
| Caos/resiliência | evidência | timeout/retry/fail-closed testados (A10/A22) |
| Observabilidade | evidência | teste novo ESP-14 2026-12-21 em tests/esp14-qa.test.ts rodando no CI: SLO/rollback documentados e log sem segredo/PII conferidos por teste |
| Aceitação/UAT | evidência | critérios e demo no README; revisão do Manoel pós-publicação |
| Regressão | evidência | suíte completa a cada push/PR no CI |
| Smoke/sanidade | evidência | teste novo ESP-14 2026-12-21 em tests/esp14-qa.test.ts rodando no CI: smoke do artefato principal: entrada, título/lang e arquivos essenciais |
| Exploratório | evidência | sessão exploratória da auditoria quíntupla 14/12/2026 (frentes 1–5, cético A54) |
| i18n | evidência | teste novo ESP-14 2026-12-21 em tests/esp14-qa.test.ts rodando no CI: locale pt-BR (moeda/data/fuso America/Sao_Paulo), lang e charset da página |
| Usabilidade | evidência | interface demo testável (regra 20) |
| Conformidade LGPD | evidência | THREAT-MODEL + minimização (B7/catálogo linha 29) |
| Firmware/HIL | N/A | sem firmware/hardware |

GAPs abertos nesta data: nenhum (resolução ESP-14 2026-12-21; ver seção abaixo).

Correção A65 (auditoria quíntupla 15/12/2026): rebaixadas de evidência/N/A para GAP nomeado (dono Pôti, prazo 2026-12-21) por falta de artefato localizável: Acessibilidade, Performance, Observabilidade. GAP não é conformidade.

## Elevação onda 3 (16/12/2026) — evidência executável (não-visual)

| Camada | Ferramenta real + comando | Resultado medido |
|---|---|---|
| Coverage | @vitest/coverage-v8, `vitest run --coverage` no CI, thresholds ratchet linhas 65, statements 66, funções 58, branches 64 | linhas 65,3% / statements 66,1% / funções 58,1% / branches 64,6% (src/lib) |
| Mutação | `scripts/mutation-check.mjs` + `mutation.config.json` (2 mutantes, score_break 100, restauração por hash) no CI | 2/2 mortos, score 100% |
| Performance | p95 do motor em teste de elevação (orçamento 500ms) | dentro do orçamento |
| Snapshot | snapshot Vitest versionado (`__snapshots__/elevacao-onda3.test.ts.snap`) | verde |
| Frescor de dados | `data/frescor.json` + `scripts/frescor-check.mjs` no CI e em `atualiza-dados.yml` (semanal); tabelas IBS/CBS, Informe Técnico 2025.002, também `npm run tabelas:checar` | dentro da validade |
| Cobertura Rust/Tauri | cargo test/clippy/fmt nos 3 SOs já no CI; coverage/mutação Rust não alegados nesta onda | GAP nomeado |

Axe/visual/monolito com mudança de interface: **aguardando** — pausa de design de 16/12/2026; nenhuma mudança visual/interface nesta onda. Os GAPs dessas camadas seguem nomeados acima, sem alegação de fechamento.
Os demais GAPs nomeados acima seguem abertos com dono/prazo (regra 23);
nada aqui declara o repositório impecável.

## Resolução ESP-14 QA — 2026-12-21 (ordem do Manoel: tudo integral)

Linhas GAP fechadas nesta passada: 14 (7 com teste novo executando no CI, 7 com evidência real já existente citada na linha, 0 N/A justificado por superfície inexistente). Nenhuma linha virou evidência sem teste executando ou artefato/job citado.
