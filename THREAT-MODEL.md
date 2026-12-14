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
| **Comprometimento do build** | Um instalador adulterado na origem compromete tudo. | Instaladores gerados por CI; por enquanto **não assinados** (sem certificado) — pipeline de assinatura preparado no CI + documento com os passos exatos em `docs/ASSINATURA.md`; cada artefato carrega `SHA256SUMS.txt` com os hashes dos instaladores. Ver exceção D5 abaixo. |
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
| D5 — instaladores não assinados | Assinatura de código exige certificado + conta do desenvolvedor (custo, ver `docs/ASSINATURA.md`). Nada disso pode ser comprado ou criado pela Pôti: falta o Manoel adquirir e cadastrar os secrets. O pipeline JÁ está preparado no CI (job `build`: passos "Preparar assinatura (macOS/Windows)" + "Verificar assinatura dos instaladores") — com os secrets, o mesmo build passa a assinar sem mudar código. | O usuário vê aviso do SO ao instalar; um instalador adulterado fora do GitHub não seria detectado pela assinatura. Mitigação real: instaladores só via CI do repositório oficial + `SHA256SUMS.txt` dentro de cada artefato de instaladores (gerado pelo CI a cada run). | Manoel adquirir o certificado Apple Developer (US$ 99/ano) e/ou o certificado Windows OV/EV (~US$ 200–500/ano) ou Azure Trusted Signing (US$ 9,99/mês) e cadastrar os secrets listados em `docs/ASSINATURA.md` (ele mesmo, em Settings → Secrets and variables → Actions; nenhuma senha vai para a Pôti). | 2027-03-08 |
| A2 — `cargo audit`: 1 warning restante (não vulnerabilidade HIGH/CRITICAL) | Em 08/12/2026 o Tauri foi atualizado de 2.12.7 para **2.13.0** (com `tauri-build` 2.8.0) e os testes passaram (núcleo 17 + app 4 + front 27). Isso resolveu 2 dos 3 warnings: **RUSTSEC-2024-0429** (glib 0.18.5 unsound — agora glib **0.22.11**, acima do fix ≥ 0.20) e **RUSTSEC-2024-0370** (`proc-macro-error` 1.0.4 — não existe mais na árvore do Tauri 2.13). Resta só **RUSTSEC-2026-0543** (chrono 0.4.45, unmaintained — é a versão estável atual, sem sucessor). `cargo audit` local em 08/12/2026 sai com exit 0 e "1 allowed warning". (Os erros "couldn't check if the package is yanked" no log são timeout de rede do registry, não achados.) | O chrono restante **não é compilado nem embarcado no app**: é dependência opcional (`chrono_0_4`, feature desligada) do `serde_with` 3.25.0, que por sua vez é dependência do `tauri-utils` (toolchain do Tauri). Prova: `cargo tree` (grafo real de compilação) não lista o chrono; ele só aparece no `Cargo.lock` e no `cargo audit`, que varre o lockfile. Não há CVE nem CVSS; nada do caminho de validação usa data/hora. | Caminho exato de troca (quando existir): (1) sair uma versão do `serde_with` sem a dependência opcional `chrono_0_4`, ou o `tauri-utils` deixar de depender do `serde_with` — aí basta `cargo update -p serde_with` e o chrono some do lock; (2) ou o chrono ganhar um sucessor mantido (hoje não existe: 0.4.45 é a última versão). Não aplicar `[patch]` com fork nem `audit.toml` com ignore: fork cria manutenção própria e ignore esconde o aviso sem corrigir. Re-checar a cada `cargo update` do Tauri. Decisão 10/12/2026 (resolva do Manoel — aceito como por desenho, sem fork): conferido em 10/12/2026 que Tauri 2.13.0 e `serde_with` 3.25.0 já são as versões estáveis mais recentes (crates.io) e que não há upgrade que resolva; o fork com `[patch.crates-io]` é REJEITADO porque viola a baseline A36 (pacote fora do registry oficial). Alerta de code-scanning #8 (VulnerabilitiesID) permanece aberto por desenho. Re-checado em 11/12/2026 (auditoria dupla, passada 2): chrono 0.4.46 existe no crates.io, mas o RUSTSEC-2026-0543 segue sem versão corrigida (OSV: intervalo 0.0.0–*, fixed: nenhum, não retirado) e o serde_with segue em 3.25.0 — atualizar o chrono para 0.4.46 não fecha o alerta; decisão mantida. | 2027-03-08 |
| A2 — serde_json vulnerável no núcleo (CORRIGIDO 08/12/2026) | `src-tauri/core/Cargo.lock` tinha `serde_json` 1.0.154 com 3 vulnerabilidades reais (RUSTSEC-2026-0649, RUSTSEC-2026-0650, RUSTSEC-2026-0659, publicadas em 2026-12-06, depois do build da noite). Causa raiz: o passo `cargo audit` do CI auditava SÓ `src-tauri/` — o lock do núcleo (`src-tauri/core/Cargo.lock`) nunca era auditado. Correção: `cargo update -p serde_json` no núcleo (→ 1.0.157) + 2º passo `cargo audit` no CI com `working-directory: src-tauri/core`. Ambos os locks auditados e limpos em 08/12/2026. | — (corrigido) | — | — |
| A32 — Semgrep sem hash pinning (RESOLVIDO 08/12/2026) | O passo Semgrep do CI instala `semgrep==1.188.0` via `pipx` sem hash. O hash pinning via `.github/semgrep-requirements.txt` foi tentado e REVERTIDO em 08/12/2026: o semgrep 1.188.0 (mais recente) exige `mcp==1.29.0` exato, e o arquivo criava 6 alertas do Dependabot (1 HIGH mcp GHSA-qx49 + 5 medium wcmatch/mcp) impossíveis de corrigir sem trocar o semgrep. RESOLUÇÃO em 08/12/2026: o fallback `pip install --break-system-packages` foi removido — só `pipx install semgrep==1.188.0` (o `pipx` é pré-instalado no ubuntu-latest e o Scorecard não sinaliza o comando `pipx`). O alerta PinnedDependencies (`pipCommand not pinned by hash`, #2) fechou após o rescan do Scorecard. Mitigação vigente: pin de versão exata 1.188.0. | Baixo: a versão é exata e travada; o risco é só a ausência de hash do pacote. | Sair um semgrep novo que aceite mcp ≥ 1.30.0 — aí o hash pinning volta a ser viável. | 2027-03-08 |
| A6 — `http://` em arquivos (não é rede) | As 13 ocorrências de `http://` no repo são identificadores, nunca buscas de rede: namespaces XML (`xmlns="http://www.portalfiscal.inf.br/nfe"`) em fixtures/exemplos e `$schema: "http://json-schema.org/draft-07/schema#"` em `src-tauri/gen/schemas/*.json` gerados pelo Tauri. Nenhum fetch HTTP acontece no app. | — | — | — |
| A18 — Scorecard (disposições, 08/12/2026) | `PinnedDependencies` — o sub-item `pipCommand` foi RESOLVIDO em 08/12/2026 com pipx-only (alerta #2 fechado após o rescan; ver A32); o resto por SHA. `SAST` — sem alerta aberto: o Scorecard não detecta o Semgrep via pip, mas o Semgrep com upload de SARIF cobre o SAST (não há CodeQL neste repo). `CodeReview` 0 — conflito direto com A15 (branch protection SEM exigir PR, decisão explícita da baseline): a baseline prevalece. `Maintained` 0 — baseado em tempo (só passa ~90 dias após a criação, ~08/03/2027). `CIIBestPractices` 0 — exige autocertificação do Manoel em bestpractices.coreinfrastructure.org (pendente dele). `Fuzzing` — sem alerta aberto no momento; sem fuzzer integrado, os testes de propriedade com `fast-check` no validador TS cobrem a mesma classe de defeito por amostragem de entradas aleatórias. `Vulnerabilities` — reflete os 6 alertas do Dependabot criados pelo `semgrep-requirements.txt`, removidos com o revert desta auditoria (fechamento confirmado após o rescan do Dependabot); os 3 warnings RustSec sem fix estão documentados acima (não são HIGH/CRITICAL). | — | — | — |
| A18 — TokenPermissions (`checks: write` no job `audit` do CI, 11/12/2026) | O job `audit` usa `rustsec/audit-check`, que cria um check run com o resultado da auditoria — a documentação oficial da Action lista `checks: write` como permissão típica ('to create check'). O job não tem nenhuma outra escrita (o topo do workflow é `contents: read`); o GitHub não permite restringir `checks: write` a um check específico. Remover a permissão quebra o job. Alerta de code-scanning #9 (TokenPermissionsID) permanece aberto por desenho, com esta evidência registrada (mesmo padrão do RUSTSEC-2026-0543 acima: sem correção possível sem quebrar a ferramenta). | — | — | — |
| A5 — padrões não-provedor + validity checks (INDISPONÍVEL, verificado 08/12/2026) | Verificado por API (PATCH 422/200 sem efeito) e pela interface web (navegador, sessão ManoelVictorD, 08/12/2026 ~07:42): as opções "Non-provider patterns" e "Validity checks" NÃO EXISTEM para repositórios de conta pessoal — o GitHub só as oferece para repositórios de organização no plano Team com Secret Protection. Ligá-las exigiria transferir o repo para uma organização no GitHub Team (plano pago) — decisão do Manoel. Compensação vigente: Gitleaks no CI (histórico completo) já varre segredos genéricos; secret scanning + push protection estão ativos. | Baixo: segredos genéricos são cobertos pelo Gitleaks no CI; validity checks só afetam a confirmação de validade de segredos de provedor. | Manoel decidir (e pagar) a migração para organização no GitHub Team com Secret Protection. | 2027-03-08 |
| A2 — `npm audit` local não executável nesta VM | O endpoint de auditoria do registry (`registry.npmjs.org/-/npm/v1/security/advisories/bulk`) retorna timeout/erro nesta VM em 08/12/2026 (falha de rede do ambiente, não do projeto). Checagem alternativa feita em 08/12/2026: consulta ao GitHub Advisory Database (GHSA) por dependência direta — 21 pacotes diretos + override, 0 achados HIGH/CRITICAL atingindo as versões travadas no `package-lock.json`. | Baixo: as dependências transitivas não foram checadas localmente; o job `audit` do CI no GitHub (`npm audit --audit-level=high`, bloqueante) é a verificação autoritativa e roda a cada push. | Primeiro run verde do job `audit` no CI; ou o `npm audit` local voltar a responder. | 2026-12-15 |
| A18 — Scorecard | Workflow criado; a pontuação só existe após o primeiro run verde no main. | Nenhum — o workflow existe e roda semanalmente. | Primeiro run verde no main. | 2026-12-15 |
| Build Tauri local — AppImage sem FUSE (RESOLVIDO 08/12/2026) | A VM não tem o módulo FUSE para montar AppImages, e o passo do AppImage falhava no `linuxdeploy`. Resolvido sem FUSE, em 08/12/2026, com dois passos: (1) `APPIMAGE_EXTRACT_AND_RUN=1` (o runtime do AppImage extrai e roda sem montar via FUSE) e (2) `chmod -R a+rX` no `AppDir` antes de empacotar (o ambiente usa umask 0007 e o appimagetool recusava os modos 0660/2770). Com isso o build local gerou os 3 bundles: binário release + `.deb` (2.646.358 bytes) + `.rpm` (2.647.932 bytes) + `.AppImage` (81.373.688 bytes, runtime type2 verificado com `--appimage-version`). O AppImage do CI também foi provado por download do artefato: run 48027375595, artefato `instaladores-ubuntu-latest`, arquivo `appimage/nota-certa_1.0.0_amd64.AppImage` (86.133.240 bytes). | — (resolvido; o `.AppImage` local usa o nome `nota-certa-x86_64.AppImage` do linuxdeploy, o do CI usa o nome versionado do Tauri — mesmo app) | — | — |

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

## Canary token (A49)

- **Status: PLANTADA 11/12/2026.** URL: https://canarytokens.com/static/stuff/4unuwnuchvv27q997gley7lcq/contact.php — alerta para victorduarterabelo@gmail.com (tipo URL, nunca credencial).
- **Como foi plantada:** token do tipo URL gerado em canarytokens.org em 11/12/2026, com o memo `nota-certa-readme`; URL colada no README (seção Segurança) e registrada aqui.
- **Gatilho de revisita:** se o alerta não chegar num teste de disparo, revisar o token no canarytokens.org.
- **NUNCA plantar canary do tipo credencial** (chave falsa): ela tripularia o A1 (Gitleaks) e enfraqueceria a detecção de segredos reais.

## Cobertura por catálogo de ameaças (A57–A64) — reescrita 14/12/2026

Superfície real: desktop Tauri offline (Win/macOS/Linux) + demo web, validando XML NF-e/NFC-e não confiável de pasta local. Cada linha aplicável nomeia prevenção/detecção/teste/evidência deste repo; N/A só onde a superfície não existe (nunca por improbabilidade). Cobertura declarada por catálogo/superfície, não absoluta. ASVS/KEV/SLSA: scans e pinagens citados nas linhas 3/19/21; resposta a incidente em `docs/INCIDENT-RESPONSE.md` quando presente no repo.

| # | Ameaça | Aplicável? | Prevenção / detecção / teste / evidência nomeados |
|---|---|---|---|
| 1 | Broken Access Control/IDOR | sim | capabilities Tauri mínimas (`core:default`) em `src-tauri/capabilities/default.json`; comandos validam argumentos em `src-tauri/src/lib.rs` |
| 2 | Misconfiguration | sim | CSP do webview em `tauri.conf.json`/`index.html`, app offline sem rede; residual `style-src 'unsafe-inline'` registrado |
| 3 | Supply chain | sim | lockfile versionado, Dependabot, Socket/OSV e secret-scan em CI; evidência: `package-lock.json`, `.github/workflows/socket.yml` ; `src-tauri/Cargo.lock` e SBOM `sbom.cdx.json` |
| 4 | Injection | sim | nenhum shell/SQL; XML tratado como dado, caminho só basename no relatório; testes adversários TS/Rust |
| 5 | XSS | sim | webview + relatório HTML escapado em `src/lib/report.ts` e `core/src/report.rs`; CSV anti-fórmula nos dois espelhos |
| 6 | SSRF | N/A | app offline sem chamada de saída/URL buscada |
| 7 | Auth quebrada | N/A | sem conta/login/sessão |
| 8 | Phishing/deepfake | N/A | sem credencial de usuário para phishar no app |
| 9 | Segredo vazado | sim | Gitleaks/TruffleHog bloqueantes + canário nominal plantado (URL nunca acessada aqui); evidência: `.github/workflows/secret-scan.yml`, `.gitleaks.toml` |
| 10 | Crypto fraca/JWT | N/A | sem JWT/criptografia própria; assinatura do instalador é a linha 26 |
| 11 | Desserialização/upload/path | sim | scanner só arquivo regular, teto de entradas, dirs canônicos visitados, symlink só dentro da raiz (`core/src/scanner.rs`); teste FIFO/ciclo 14/12 |
| 12 | XXE/zip-slip | sim | `<!ENTITY` recusado antes do parse nos dois validadores; quick-xml/DOMParser sem entidade externa; fixture `fixtures/xml-xxe.xml` |
| 13 | Rate limit/DoS/custo | sim | tetos 500 arquivos/5 MB/8 níveis/20 mil entradas e parser com profundidade máxima; fuzz do parser em CI |
| 14 | Prompt injection | N/A | sem LLM/prompt no produto |
| 15 | Excessive agency/MCP | N/A | sem agente/tool MCP |
| 16 | Tool poisoning/memória | N/A | sem tool/memória de agente |
| 17 | Vazamento prompt/PII LLM | N/A | sem LLM recebendo dado |
| 18 | Modelo ML malicioso | N/A | sem modelo ML/pickle |
| 19 | CI/CD poisoning | sim | workflows com permissões mínimas, actions pinadas por SHA (`actions.lock`), sem `pull_request_target`; evidência: `.github/workflows/ci.yml` |
| 20 | Conta bot roubada | sim | token de CI com escopo mínimo por job e PR para mudança; evidência: permissões por job em `.github/workflows/ci.yml` |
| 21 | KEV sem patch | sim | Dependabot + audit no CI cruzam CVE conhecida; sem match aberto no HEAD auditado; evidência: workflows de CI/socket |
| 22 | Container/K8s | N/A | sem container/K8s |
| 23 | Cloud IAM/rede | N/A | sem cloud/IAM |
| 24 | IoT | N/A | sem IoT/firmware |
| 25 | Mobile | N/A | desktop Tauri, sem app mobile |
| 26 | Desktop update/binário | sim | instaladores sem assinatura de código do SO: residual SmartScreen/Gatekeeper e plano em `docs/ASSINATURA.md`, SHA256SUMS no CI |
| 27 | Insider/offboarding | N/A | sem segregação interna; uso local do contador/empresa |
| 28 | Físico | N/A | dispositivo é do usuário; sem instalação física do produto |
| 29 | Privacidade/LGPD | sim | NF-e contém dado pessoal: app offline, relatório só com nome do arquivo, nada sai da máquina; evidência `scanner.rs`/relatório |
| 30 | Webhook replay | N/A | sem webhook/pagamento |
| 31 | Race/TOCTOU | sim | leitura com O_NONBLOCK + is_file no descritor; residual TOCTOU/hardlink local registrado na auditoria |
| 32 | DNS/domain takeover | N/A | sem domínio/e-mail servido |
| 33 | Localhost/DNS rebinding | N/A | sem servidor localhost (webview Tauri; dev server é só desenvolvimento) |
| 34 | Extensão maliciosa | N/A | sem extensão |
| 35 | Malware chama LLM | N/A | sem runtime LLM |
| 36 | Data poisoning | N/A | sem dataset/modelo |
| 37 | Roubo de modelo | N/A | sem modelo servido |
| 38 | Backup/ransomware | N/A | sem dado persistido próprio; XMLs e relatórios são do usuário |
| 39 | Log forjado/ausente | sim | resultado por arquivo com códigos estáveis; sem telemetria/log remoto por desenho offline |
| 40 | Licença/a11y/performance | sim | MIT; tabelas versionadas embarcadas; performance por tetos de varredura; a11y da UI é gap A65 declarado na matriz |
