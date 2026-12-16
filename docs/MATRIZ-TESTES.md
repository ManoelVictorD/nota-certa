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
| E2E/UI | GAP | aplicável sem evidência automatizada — dono Pôti, prazo 2026-12-21, re-verificação na auditoria seguinte (regra 23) |
| Acessibilidade | GAP | GAP nomeado (auditoria quíntupla 15/12/2026: evidência declarada sem artefato/teste localizável) — dono Pôti, prazo 2026-12-21, re-verificação na auditoria seguinte (regra 23) |
| Visual/regressão | GAP | aplicável sem evidência automatizada — dono Pôti, prazo 2026-12-21, re-verificação na auditoria seguinte (regra 23) |
| Performance | GAP | GAP nomeado (auditoria quíntupla 15/12/2026: evidência declarada sem artefato/teste localizável) — dono Pôti, prazo 2026-12-21, re-verificação na auditoria seguinte (regra 23) |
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
| Pentest | GAP | aplicável sem evidência automatizada — dono Pôti, prazo 2026-12-21, re-verificação na auditoria seguinte (regra 23) |
| Mutação | GAP | aplicável sem evidência automatizada — dono Pôti, prazo 2026-12-21, re-verificação na auditoria seguinte (regra 23) |
| Property-based | evidência | property-based na suíte |
| Snapshot | GAP | aplicável sem evidência automatizada — dono Pôti, prazo 2026-12-21, re-verificação na auditoria seguinte (regra 23) |
| Compatibilidade | evidência | matriz de versões no CI |
| Dispositivo | GAP | aplicável sem evidência automatizada — dono Pôti, prazo 2026-12-21, re-verificação na auditoria seguinte (regra 23) |
| Responsivo | GAP | aplicável sem evidência automatizada — dono Pôti, prazo 2026-12-21, re-verificação na auditoria seguinte (regra 23) |
| Offline/PWA | N/A | sem PWA nem site publicado |
| Migração/dados | GAP | aplicável sem evidência automatizada — dono Pôti, prazo 2026-12-21, re-verificação na auditoria seguinte (regra 23) |
| Backup/restore | GAP | aplicável sem evidência automatizada — dono Pôti, prazo 2026-12-21, re-verificação na auditoria seguinte (regra 23) |
| Caos/resiliência | evidência | timeout/retry/fail-closed testados (A10/A22) |
| Observabilidade | GAP | GAP nomeado (auditoria quíntupla 15/12/2026: evidência declarada sem artefato/teste localizável) — dono Pôti, prazo 2026-12-21, re-verificação na auditoria seguinte (regra 23) |
| Aceitação/UAT | evidência | critérios e demo no README; revisão do Manoel pós-publicação |
| Regressão | evidência | suíte completa a cada push/PR no CI |
| Smoke/sanidade | GAP | aplicável sem evidência automatizada — dono Pôti, prazo 2026-12-21, re-verificação na auditoria seguinte (regra 23) |
| Exploratório | evidência | sessão exploratória da auditoria quíntupla 14/12/2026 (frentes 1–5, cético A54) |
| i18n | GAP | aplicável sem evidência automatizada — dono Pôti, prazo 2026-12-21, re-verificação na auditoria seguinte (regra 23) |
| Usabilidade | evidência | interface demo testável (regra 20) |
| Conformidade LGPD | evidência | THREAT-MODEL + minimização (B7/catálogo linha 29) |
| Firmware/HIL | N/A | sem firmware/hardware |

GAPs abertos nesta data: E2E/UI, Visual/regressão, Pentest, Mutação, Snapshot, Dispositivo, Responsivo, Migração/dados, Backup/restore, Smoke/sanidade, i18n.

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
