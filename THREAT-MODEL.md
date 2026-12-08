# Modelo de Ameaças — nota-certa

> Documento vivo, versão 1.0 — 2026-12-08. Revisar a cada release e sempre
> que mudar o parser, as tabelas, os limites da varredura ou a superfície
> de IPC.

## 1. O que o app protege (e de quem)

| Ativo | Ameaça | Controle |
|---|---|---|
| XMLs de NF-e/NFC-e no disco | Vazamento para a rede (nuvem, telemetria, update que telefona) | O app é 100% offline: nenhuma requisição, nenhuma conta, nenhum envio. A varredura é só leitura. |
| Parser XML | XXE / billion laughs (entidade externa lendo arquivo do disco, expansão exponencial) | XML com `<!ENTITY` é recusado antes do parse (Rust e TypeScript); o quick-xml não expande entidades externas; o DOMParser do navegador também não resolve entidade externa. Teste em `src-tauri/core/tests/validator.rs` e `tests/adversario.test.ts`. |
| XML malformado / truncado | Nota parcial passando como válida | O parser recusa XML sem fechamento de elemento (pilha aberta no EOF) e qualquer erro de parse vira `E_XML_MALFORMADO` — falha fechada, nunca aprovação parcial. |
| Pasta do usuário | Path traversal / symlink para fora da pasta escolhida | Varredura com canonicalização da raiz; symlink só é seguido se o destino canônico ficar dentro da raiz; profundidade máxima de 8 níveis; o relatório mostra só o nome do arquivo, nunca o caminho. |
| Pasta do usuário | DoS por volume (pasta gigante, XML gigante, nota com milhares de itens) | Limites: 500 XMLs por varredura, 5 MB por arquivo, 990 itens por nota (limite do leiaute). Acima disso, recusa tratada. |
| Relatório exportado | Injeção de HTML no relatório (XSS ao abrir o HTML) | Todo conteúdo vindo do XML é escapado no HTML (Rust e TypeScript). |
| Relatório exportado | Injeção de fórmula de planilha no CSV (execução ao abrir no Excel) | Campo que começa com `=`, `+`, `-`, `@`, tab ou CR é prefixado com apóstrofo (Rust e TypeScript). Teste em ambos os lados. |
| Decisão do usuário | Validar e achar que a SEFAZ vai aceitar | Aviso obrigatório no README, na tela e no relatório: "Validar não garante aceitação pela SEFAZ" + "confirme com o seu contador". |
| Vazamento por log/erro | Caminho interno ou conteúdo do XML em log ou mensagem de erro | Erros genéricos em pt-BR, sem stack trace nem caminho interno (A8); o scanner devolve mensagens fixas. |
| Supply chain | Dependência vulnerável ou Action comprometida | `cargo audit` + `npm audit --audit-level=high` + Trivy bloqueantes no CI; Actions fixadas por SHA + `actions.lock`; Dependabot; lockfiles versionados. |
| Segredo no código | Chave/token commitado | Gitleaks no CI (histórico completo) + secret scanning + push protection no GitHub. |
| Decisão tributária | cClassTrib fora da tabela embarcada tratado como erro | A lista embarcada é um subconjunto verificado (31/173): código fora dela gera **aviso**, nunca erro — o validador não reprova o que não conhece. |

## 2. O que o app NÃO protege (limites honestos)

| Limite | Por quê | O que fazer |
|---|---|---|
| **Aceitação pela SEFAZ** | O app confere leiaute e tabelas (NT 2025.002); a SEFAZ aplica outras regras e o estado do cadastro do emitente. | Confirmar com o contador antes de emitir; o app é pré-validação, não garantia. |
| **Enquadramento tributário correto** | CST/cClassTrib "válidos" podem estar errados para a operação (a hipótese legal é decisão humana). | O contador define o enquadramento; o app só confere formato, tabela e coerência. |
| **Tabela oficial desatualizada** | O Informe Técnico muda; a tabela embarcada é conferida numa data (ver `conferido_em`). | Atualizar com `npm run tabelas:atualizar` quando sair versão nova do IT 2025.002; o app mostra a versão da tabela na tela e no relatório. |
| **XML gerado errado na origem** | O app aponta o erro, mas não corrige o emissor. | Corrigir no sistema emissor; o relatório diz o campo exato. |
| **Arquivo malicioso além do XML** | A varredura lê só arquivos `.xml` e só o conteúdo como texto; nada é executado. | Manter o antivírus do sistema; o app nunca executa conteúdo de arquivo. |
| **Comprometimento do build** | Um instalador adulterado na origem compromete tudo. | Instaladores gerados por CI; por enquanto **não assinados** (sem certificado) — ver exceção abaixo. |
| **Privacidade do relatório exportado** | O relatório contém chave, emitente e achados das notas. | Guardar o HTML/CSV onde você confia; ele só é criado quando você exporta. |

## 3. Superfície de ataque

- **IPC Tauri (3 comandos):** `info_tabelas` (sem argumento), `validar_pasta`
  (caminho validado: não vazio, ≤ 4096 caracteres; o scanner canonicaliza
  e recusa pasta inexistente com mensagem genérica), `validar_xml_texto`
  (texto + nome; o nome é sanitizado — separadores de caminho descartados,
  ≤ 255 caracteres; o texto passa pelo mesmo validador do núcleo). O
  front-end não recebe acesso a arquivos nem a rede
  (`capabilities/default.json`: só `core:default`).
- **Arquivos XML (entrada não confiável):** qualquer XML da pasta é dado
  hostil por definição — parser sem XXE, limites de tamanho, recusa de
  entidade, escape na saída. O front-end também valida no modo navegador
  com o validador TypeScript (espelho do Rust).
- **Tabela embarcada (`src/data/tabelas-ibs-cbs.json`):** arquivo de dados
  versionado, lido em tempo de compilação pelo Rust e importado pelo
  TypeScript — uma única fonte de verdade. O comando
  `npm run tabelas:checar` trava a consistência (18 CST, coerência
  cClassTrib↔CST) no CI.
- **Webview:** CSP restritiva (`default-src 'self'`), sem dependência
  externa, sem `unsafe-eval`; nenhuma fonte, script ou estilo de CDN.
- **Modo demo (navegador):** só existe para testar a UI no `vite dev`.
  Usa o validador TypeScript e lê arquivos no navegador — nunca envia nada.
  A UI avisa que está no modo demonstração.

## 4. Exceções registradas (baseline §5)

| Item | Motivo | Risco aceito | Gatilho de revisita | Prazo |
|---|---|---|---|---|
| D5 — instaladores não assinados | Sem certificado de assinatura de código (custo). | O usuário vê aviso do SO ao instalar; um instalador adulterado fora do GitHub não seria detectado pela assinatura. Mitigação: instaladores só via CI do repositório oficial + hashes no release. | Quando houver certificado (ou decisão de adquirir). | 2027-03-08 |
| A32 — Python do sistema 3.12.3 abaixo do mínimo 3.12.16 | O ambiente local tem Python 3.12.3; nenhum script do projeto usa Python como runtime (o comando de tabelas é Node; o CI usa o Python do runner do GitHub Actions, não o local). | Baixo: o Python local não executa código do projeto nem do CI. O passo Semgrep do CI usa `pipx` no runner — versão gerida pelo GitHub. | Atualização do Python do sistema para ≥ 3.12.16; ou qualquer script do projeto passar a usar Python. | 2027-03-08 |
| A2 — `cargo audit`: 3 warnings (não vulnerabilidades HIGH/CRITICAL) | RUSTSEC-2026-0543 (chrono 0.4.45, unmaintained — é a versão estável atual, sem sucessor); RUSTSEC-2024-0370 (proc-macro-error 1.0.4, unmaintained — transitiva do toolchain Tauri); RUSTSEC-2024-0429 (glib 0.18.5, unsound — transitiva do gtk-rs; o fix exige glib ≥ 0.20, que a árvore do Tauri 2.12 não usa). `cargo audit` local em 08/12/2026 sai com 0 — são avisos, não falhas. (Os erros "couldn't check if the package is yanked" no log são timeout de rede do registry, não achados.) | Nenhum dos três é vulnerabilidade explorável no app (sem CVE, sem CVSS HIGH/CRITICAL); o glib unsound afeta iteração de variantes GVariant, não o caminho de validação. | Atualização do Tauri para versão que use glib ≥ 0.20; ou fix do chrono. | 2027-03-08 |
| A2 — `npm audit` local não executável nesta VM | O endpoint de auditoria do registry (`registry.npmjs.org/-/npm/v1/security/advisories/bulk`) retorna timeout/erro nesta VM em 08/12/2026 (falha de rede do ambiente, não do projeto). Checagem alternativa feita em 08/12/2026: consulta ao GitHub Advisory Database (GHSA) por dependência direta — 21 pacotes diretos + override, 0 achados HIGH/CRITICAL atingindo as versões travadas no `package-lock.json`. | Baixo: as dependências transitivas não foram checadas localmente; o job `audit` do CI no GitHub (`npm audit --audit-level=high`, bloqueante) é a verificação autoritativa e roda a cada push. | Primeiro run verde do job `audit` no CI; ou o `npm audit` local voltar a responder. | 2026-12-15 |
| A18 — Scorecard | Workflow criado; a pontuação só existe após o primeiro run verde no main. | Nenhum — o workflow existe e roda semanalmente. | Primeiro run verde no main. | 2026-12-15 |
| Build Tauri local — AppImage sem FUSE | O build completo roda localmente (binário release + `.deb` + `.rpm` gerados e verificados em 08/12/2026), mas o passo do AppImage falha no `linuxdeploy` — a VM não tem o módulo FUSE para montar AppImages (mesma limitação documentada no notas-blindadas). | Baixo: o instalador `.deb`/`.rpm` cobre o Linux local; o CI do GitHub Actions (com FUSE) gera os três bundles (.deb/.rpm/.AppImage) a cada push. | Rodar `npm run tauri -- build` numa máquina com FUSE, ou ver o artefato AppImage do CI. | 2027-03-08 |

## 5. Teste adversário (A21) — antes da v1.0.0

Vetores tentados (código em `src-tauri/core/tests/validator.rs`,
`src-tauri/src/lib.rs` e `tests/adversario.test.ts`):

1. XML com `<!ENTITY SYSTEM "file:///etc/passwd">` → recusado (`E_ENTIDADE_XML`); o conteúdo da entidade nunca aparece no resultado. ✅ bloqueado
2. Entidades aninhadas (billion laughs) → recusadas pelo mesmo check. ✅ bloqueado
3. XML malformado/truncado (tags sem fechamento) → reprovado (`E_XML_MALFORMADO`), nunca aprovado parcial. ✅ bloqueado
4. Arquivo que não é NF-e (outra raiz) → reprovado (`E_NAO_NFE`). ✅ bloqueado
5. Arquivo de 6 MB → recusado (`E_ARQUIVO_GRANDE`). ✅ bloqueado
6. Pasta inexistente → erro tratado, genérico, sem vazar o caminho. ✅ bloqueado
7. Pasta com mais de 500 XMLs → recusa tratada. ✅ bloqueado (limite do scanner)
8. Symlink para fora da pasta → ignorado na varredura. ✅ bloqueado (lógica do scanner)
9. Nome de arquivo com `../` → tratado como nome, nunca como caminho. ✅ bloqueado
10. Emitente com `<img onerror>` → escapado no HTML do relatório. ✅ bloqueado
11. Emitente com `=2+5+cmd` → neutralizado no CSV (prefixo `'`). ✅ bloqueado
12. vBC negativo / com texto → erro; vBC ausente em CST com valores → aviso. ✅ bloqueado
13. CST 999 desconhecido / formato `00A` → erro; cClassTrib incoerente → erro. ✅ bloqueado

## 6. Mapa OWASP (A30)

- **A01 Broken Access Control:** N/A — app local de usuário único; não há contas nem dados de terceiros.
- **A02 Security Misconfiguration:** CSP restritiva, capabilities mínimas, sem servidor, sem segredo em config.
- **A03 Software Supply Chain Failures:** audit bloqueante (cargo + npm), Trivy, SHA pins + actions.lock, Dependabot, lockfiles.
- **A04 Cryptographic Failures:** N/A — o app não cifra nada (não há segredo a proteger; os XMLs são dados do próprio usuário, lidos localmente).
- **A05 Injection:** XXE recusado; XSS escapado no HTML; injeção de fórmula neutralizada no CSV; path traversal bloqueado no scanner.
- **A06 Insecure Design:** threat model escrito antes do código; falha fechada em todo parse/validação (erro nunca vira aprovação).
- **A07 Authentication Failures:** N/A — sem login (app local, sem conta).
- **A08 Software or Data Integrity Failures:** tabela embarcada versionada + `tabelas:checar` no CI; relatório nunca modifica os XMLs (varredura só leitura).
- **A09 Security Logging and Alerting Failures:** nenhum dado sensível em log; erros genéricos.
- **A10 Mishandling of Exceptional Conditions:** erro em parse, varredura ou exportação resulta em recusa/erro tratado — nunca em aprovação parcial ou liberação.

## 7. Plano de resposta a incidente (A26)

Ver `docs/INCIDENT-RESPONSE.md`.
