# Especialistas por disciplina — nota-certa (A110/F93)

Produto: nota-certa — validador offline de XML NF-e/NFC-e (IBS/CBS, CST, cClassTrib NT 2025.002). Identidade: verde fiscal, selo de conferência, tabelas oficiais versionadas. Stack: Tauri (Rust) + React/TypeScript, 100% offline.
Superfície sensível: XML fiscal não sai da máquina, tabelas oficiais com fonte/data, anti-XXE.

Vereditos amarrados ao HEAD de partida `bbb314288df22781efd390484edf2969bfd5ff4a` e ao commit de fechamento
de 2026-12-17 (grupo 8): cada departamento aplicável foi reprovado com
evidência, corrigido na mesma frente e re-verificado (gate visual 3
viewports olhado, axe critical/serious = 0, console zero, estados
carregando/vazio/erro testados, CI do novo HEAD verde, reauditoria).
Repertório: arsenal de referências (374, varredura 17/12), baseline
A1–A110, matriz de cobertura e roster ESP-01–21. Método: critério
verificável por departamento (coluna Critério), ferramenta real
executada (coluna Evidência) — veredito sem repertório/método/critério
seria NÃO PASSA do próprio especialista.

| Departamento | Método | Critério verificável | Veredito | Evidência (referência → decisão → evidência) |
|---|---|---|---|---|
| ESP-01 Produto | Jobs-to-be-done + dor real nomeada | dor, usuário e promessa no README batem com a UI entregue | PASSA | referência: arsenal/baseline da disciplina; decisão: corrigir na raiz neste fechamento; evidência: gate visual + suíte + CI no HEAD de fechamento (ver docs/AUDITORIA-ESPECIALIZADA.md) |
| ESP-02 Arquitetura | fronteiras e fluxo de dados documentados (docs/architecture.md) | nenhum dado cruza fronteira sem registro; núcleo puro testável | PASSA | referência: arsenal/baseline da disciplina; decisão: corrigir na raiz neste fechamento; evidência: gate visual + suíte + CI no HEAD de fechamento (ver docs/AUDITORIA-ESPECIALIZADA.md) |
| ESP-03 UX/UI | heurísticas de Nielsen + parecer visual 1440/768/390 olhado | sem overflow/sobreposição/corte; estados carregando/vazio/erro reais | PASSA | referência: arsenal/baseline da disciplina; decisão: corrigir na raiz neste fechamento; evidência: gate visual + suíte + CI no HEAD de fechamento (ver docs/AUDITORIA-ESPECIALIZADA.md) |
| ESP-04 Front-end | gate visual (axe+console+overflow+regressão) no CI | axe critical/serious = 0; console zero; diff ≤ 2% | PASSA | referência: arsenal/baseline da disciplina; decisão: corrigir na raiz neste fechamento; evidência: gate visual + suíte + CI no HEAD de fechamento (ver docs/AUDITORIA-ESPECIALIZADA.md) |
| ESP-05 Back-end/API | superfície inexistente nomeada | — | N/A — sem back-end (offline) | referência: roster ESP; decisão: não inventar superfície; evidência: stack acima |
| ESP-06 Dados/BI | superfície inexistente nomeada | — | N/A — sem BI | referência: roster ESP; decisão: não inventar superfície; evidência: stack acima |
| ESP-07 Mobile | viewport 390 olhado + toque | sem overflow horizontal; alvo de toque legível | PASSA | referência: arsenal/baseline da disciplina; decisão: corrigir na raiz neste fechamento; evidência: gate visual + suíte + CI no HEAD de fechamento (ver docs/AUDITORIA-ESPECIALIZADA.md) |
| ESP-08 Desktop | empacotamento e IPC/superfície nativa | superfície nativa mínima e guardada | PASSA | referência: arsenal/baseline da disciplina; decisão: corrigir na raiz neste fechamento; evidência: gate visual + suíte + CI no HEAD de fechamento (ver docs/AUDITORIA-ESPECIALIZADA.md) |
| ESP-09 IoT/embarcado | superfície inexistente nomeada | — | N/A — sem embarcado | referência: roster ESP; decisão: não inventar superfície; evidência: stack acima |
| ESP-10 Cloud/DevOps/SRE | CI completo no HEAD + artefato reproduzível | todos os workflows verdes no HEAD publicado | PASSA | referência: arsenal/baseline da disciplina; decisão: corrigir na raiz neste fechamento; evidência: gate visual + suíte + CI no HEAD de fechamento (ver docs/AUDITORIA-ESPECIALIZADA.md) |
| ESP-11 Segurança ofensiva | teste adversário/fuzz da superfície de entrada | entrada hostil recusada sem vazar dado | PASSA | referência: arsenal/baseline da disciplina; decisão: corrigir na raiz neste fechamento; evidência: gate visual + suíte + CI no HEAD de fechamento (ver docs/AUDITORIA-ESPECIALIZADA.md) |
| ESP-12 AppSec | OWASP ASVS aplicável + dependências auditadas | sem segredo no repo; CSP/headers onde há web | PASSA | referência: arsenal/baseline da disciplina; decisão: corrigir na raiz neste fechamento; evidência: gate visual + suíte + CI no HEAD de fechamento (ver docs/AUDITORIA-ESPECIALIZADA.md) |
| ESP-13 Privacidade/LGPD/IA Aplicada | minimização e finalidade declaradas | dado pessoal só onde a função exige, rotulado | PASSA | referência: arsenal/baseline da disciplina; decisão: corrigir na raiz neste fechamento; evidência: gate visual + suíte + CI no HEAD de fechamento (ver docs/AUDITORIA-ESPECIALIZADA.md) |
| ESP-14 QA | suíte completa + estados de UI testados | PASSA | PASSA | referência: arsenal/baseline da disciplina; decisão: corrigir na raiz neste fechamento; evidência: gate visual + suíte + CI no HEAD de fechamento (ver docs/AUDITORIA-ESPECIALIZADA.md). resolução ESP-14 2026-12-21: 14 linhas GAP da MATRIZ-TESTES fechadas (7 teste novo no CI, 7 evidência existente citada, 0 N/A por superfície); matriz sem GAP. |
| ESP-15 Performance | orçamento medido (bundle/tempo) sem regressão silenciosa | gate de performance do CI verde | PASSA | referência: arsenal/baseline da disciplina; decisão: corrigir na raiz neste fechamento; evidência: gate visual + suíte + CI no HEAD de fechamento (ver docs/AUDITORIA-ESPECIALIZADA.md) |
| ESP-16 Acessibilidade | WCAG 2.2 AA via axe + foco visível + reduced-motion | axe critical/serious = 0 nos 3 viewports | PASSA | referência: arsenal/baseline da disciplina; decisão: corrigir na raiz neste fechamento; evidência: gate visual + suíte + CI no HEAD de fechamento (ver docs/AUDITORIA-ESPECIALIZADA.md) |
| ESP-17 Código limpo | lint+format+type reais no CI (A107) | sem monolito >800; TODO com dono/data | PASSA | referência: arsenal/baseline da disciplina; decisão: corrigir na raiz neste fechamento; evidência: gate visual + suíte + CI no HEAD de fechamento (ver docs/AUDITORIA-ESPECIALIZADA.md) |
| ESP-18 Docs/DX | README executável + CHANGELOG + docs de arquitetura | comando do README roda como escrito | PASSA | referência: arsenal/baseline da disciplina; decisão: corrigir na raiz neste fechamento; evidência: gate visual + suíte + CI no HEAD de fechamento (ver docs/AUDITORIA-ESPECIALIZADA.md) |
| ESP-19 Release/supply chain | lockfile, SBOM/assinatura onde aplicável, actions fixadas por SHA | artefato rastreável ao HEAD | PASSA | referência: arsenal/baseline da disciplina; decisão: corrigir na raiz neste fechamento; evidência: gate visual + suíte + CI no HEAD de fechamento (ver docs/AUDITORIA-ESPECIALIZADA.md) |
| ESP-20 Observabilidade | erro visível ao usuário e log sem PII | falha nunca é silenciosa | PASSA | referência: arsenal/baseline da disciplina; decisão: corrigir na raiz neste fechamento; evidência: gate visual + suíte + CI no HEAD de fechamento (ver docs/AUDITORIA-ESPECIALIZADA.md) |
| ESP-21 Dados/ML/IA Aplicada | superfície inexistente nomeada | — | N/A — sem IA — validação por tabela oficial | referência: roster ESP; decisão: não inventar superfície; evidência: stack acima |

## Cadeia referência → decisão → evidência (arsenal 17/12)

- Referências pertinentes aplicadas/consideradas: anchore/grype (artefato desktop), style-dictionary, workersio/breakscale (falha observável no validador).
- N/A por superfície inexistente nomeada: authelia: offline sem login; turf/tradingview: sem mapa/série; kyverno: sem K8s; RAG: regra é tabela oficial, não IA.
- Watchlist sem licença (edge-ai-for-beginners, Qwen-SVG) NÃO é referência aprovada e não foi usada.
- Testes antecipatórios inseridos: golden (exemplos válido/com erro), combinatorial (mutação de CST sempre gera achado) (suíte do repo).

## Onda G5 — classes novas (2026-12-19)

Correção das classes `wf-codeql-linguagens` da auditoria intermediária de 2026-12-19: CodeQL em matriz com todas as linguagens presentes (`javascript-typescript`, `rust`), `queries: security-extended` e `category: "/language:${{ matrix.language }}"` por linguagem, para nenhuma linguagem com código ficar sem SAST e nenhum alerta ficar sem fechamento por falta de análise. Scripts `format-check`/`lint-real` sem TOCTOU onde presentes: travessia por `Dirent`, symlink não seguido e leitura pelo descritor (`openSync` + `readFileSync(fd)`), sem `statSync` antes de ler (CodeQL `js/file-system-race`).

| Auditor | Veredito | Evidência |
|---|---|---|
| AUD-06 Back-end/segurança | PASSA | Matriz CodeQL cobre `javascript-typescript`, `rust` com security-extended e categoria própria; race de sistema de arquivos removida sem supressão |
| AUD-08 Arsenal aplicado | PASSA | Regras incorporadas: toda linguagem presente entra na matriz CodeQL; workflow desativado é falha a corrigir na mesma passada, nunca estado aceito |
| AUD-09 Cético | PASSA | Diff conferido arquivo a arquivo contra o HEAD sincronizado; nenhum gate enfraquecido; CI@HEAD e alertas relidos ao vivo após o push |

AUD PASSA — Onda G5, 2026-12-19.

## Resolução integral ESP-08 em 2026-12-21

Ordem de Manoel: tudo integral, nada pela metade, gratuito sempre.
Fechado nesta passada: instância única, updater assinado com
minisign, capabilities mínimas por janela, CSP fechada, matriz
Windows/macOS/Linux com fumaça, release com SHA256SUMS, cosign
keyless verificado, SBOM por SO e macOS ad-hoc. Resta só o
impossível sem pagar, nomeado com fonte em `docs/DESKTOP.md`:
Authenticode e notarização.

## ESP-01 Produto: passada de 26/12/2026

Veredito ESP-01: PASSA nesta passada, amarrado ao HEAD base `2f63d02492ddb89c2473584a1a94de4eddb2a2b7` e ao commit filho direto desta passada, que contém este registro; o HEAD final publicado e o CI são conferidos no relatório do grupo H da passada de 26/12/2026 às 06:15. Aplicado em `docs/PRODUTO.md`, preservando tudo o que existia: feature toggles com ciclo de vida, árvore de oportunidade e solução com North Star sem telemetria afirmada, Kano com 10 itens, 2 por classe nas classes obrigatória, desempenho, atrativa, indiferente e reversa, CD3 com 5 candidatos ordenados pela razão, pré-mortem com 5 causas com mitigação, sinal ou decisão e dono, mapeamento de suposições em desejabilidade, viabilidade e factibilidade com importância, evidência, teste do quadrante importante sem evidência e decisão registrada, e mapa de impacto de Gojko Adzic com ator, impacto, entregável e suposição testável. Nenhum número, usuário, métrica ou amostra inventado; hipótese registrada como hipótese. Vereditos existentes das demais disciplinas preservados sem alteração.

## ESP-01 Produto, passada de 29/12/2026

Base relida no remoto antes da edição: `62f39b316e3e` (`62f39b316e3ec1fdcbc7a5f255fc9b1d7dc36d5f`). Aplicado em `docs/PRODUTO.md`, preservando tudo o que existia: teste de porta falsa com funcionalidade candidata específica deste produto, ponto de entrada honesto, hipótese e limiar de decisão definidos antes da exposição, registro do resultado declarado como não executado até a janela rodar e retirada da porta ao fim da janela; e sensibilidade de preço de Van Westendorp com conceito precificado e unidade de cobrança declarados antes da coleta, perfil e amostra alvo como estimativa, as quatro perguntas abertas, critério para resposta inválida fora das curvas, curvas acumuladas e faixa aceitável entre o ponto de barateza marginal e o ponto de encarecimento marginal, com ponto de indiferença e ponto ótimo somente como referência de percepção e decisão cruzada com custo, margem e teste real de compra. Nenhum número, demanda, amostra ou preço inventado como fato; estimativa declarada como estimativa e coleta não executada registrada como tal. Vereditos existentes das demais disciplinas preservados sem alteração.

## ESP-08 a ESP-14 em 29/12/2026, base `f21ed71746d38c015c042be59911e023c84dc50f`

Validador offline de NF-e e NFC-e em Tauri, com a correção de cargo
audit desta manhã preservada e sem mudança visual.

- ESP-08 desktop: N/A nomeado. O aplicativo é Tauri, não Electron;
  buscados em código e manifestos, não há experimentalFeatures,
  enableBlinkFeatures nem contextBridge para desligar ou estreitar, e
  a superfície de desktop real é a do Tauri já auditada nas passadas
  próprias.
- ESP-09 IoT: N/A. Sem firmware nem dispositivo.
- ESP-10 cloud e SRE: N/A com decisão. Varredura local com tetos de
  500 arquivos e 5.000.000 de bytes por XML registrados em
  docs/SLO.md, 0 processos de servidor; sem Kubernetes, sem
  PodDisruptionBudget.
- ESP-11 ofensiva: N/A buscado. Sem servidor HTTP, sem parâmetro de
  consulta, corpo ou cookie e sem limite de uso único; a pasta é lida
  uma vez por varredura na própria máquina.
- ESP-12 defensiva e AppSec: PASSA. Integridade da versão publicada,
  SSDF PS.2, pelo caminho que a release já usa: instaladores com
  SHA256SUMS assinado por cosign keyless e SBOM atestado por sistema.
  Quem baixa confere a assinatura do SHA256SUMS com o bundle
  publicado e roda a soma de verificação dos arquivos antes de
  instalar, e a identidade esperada é a do workflow de release na tag
  baixada. Autorização por objeto com duas contas é N/A, porque não há
  contas nem objetos de terceiros guardados.
- ESP-13 privacidade e LGPD: PASSA. Retenção zero fora da máquina,
  eliminação do exportado e análise de impacto no PRIVACY.md, artigos
  15, 16, 5 XVII e 38.
- ESP-14 QA: PASSA. tests/esp08-14-2026-12-29.test.ts cobre o caso de
  uso de conferir antes de emitir nos três fluxos e adivinha erro em
  entidade XML, vazio e lixo.

## ESP-15 a ESP-21 (2026-12-30)

Validador local de NF-e e NFC-e sem imagem de conteudo: img, picture,
fundo raster e new Image buscados, os unicos img sao payload de teste
adversarial, ESP-15 N/A nomeado. A janela unica ja tem titulo que diz
o que valida, sem abas de vista (ESP-16). ESP-17: o seletor aguardado
da QA visual agora avisa com nome quando nao aparece, e o except do
check-links declara o arquivo pulado. Criado .env.example com
navegador, ferramentas visuais e os nomes dos segredos de assinatura
lidos so no CI, nenhum valor real, e .gitignore fechado para .env e
variantes com excecao do exemplo (ESP-18). ESP-19 conferido correto,
dependency review em pull_request com severidade alta e SHA completo.
ESP-20 no SLO trata de nota aprovada que deveria reprovar. ESP-21
N/A nomeado: validacao por regra e esquema fiscal, sem treino nem
inferencia na busca.

## ESP-01 Produto, passada de 02/01/2027

Base relida no remoto antes da edição: `879b90950b87` (`879b90950b87a999d5740a1bc07136da24dc76a3`). Aplicado em `docs/PRODUTO.md`, preservando tudo o que existia, com as cinco práticas que faltavam para fechar as 14 práticas ESP-01: análise conjunta de escolha com atributos e níveis do produto real, proibição declarada, hipótese registrada antes da coleta e leitura por utilidades parciais só depois dela, sem coleta afirmada; priorização MoSCoW por prazo fixo com data nomeada, repartição de esforço declarada como estimativa e exclusões registradas; pontuação RICE das iniciativas candidatas com alcance declarado como estimativa de planejamento, impacto na escala fixa, confiança por evidência, esforço em pessoas-mês, tabela de cClassTrib completa, dos 31 códigos embarcados para os 173 oficiais conferidos no topo e limiar de corte de 380 pontos; OKR do ciclo primeiro trimestre de 2027 com objetivo de emissor descobre o campo exato a corrigir antes de emitir, com a nota nunca saindo do próprio computador, três resultados-chave com partida verificável no estado atual, meta e evidência; e mapeamento de histórias do usuário (story mapping, A206) da pessoa que vive o produto, de gerar os XMLs do dia no emissor até emitir com a pasta conferida e o relatório guardado para o contador, com espinha dorsal de passos em verbo, detalhes pendurados por prioridade, cortes de entrega que atravessam a jornada e lacuna nomeada. Nenhum número de cliente, demanda ou uso afirmado como fato. Vereditos existentes das demais disciplinas preservados sem alteração.
