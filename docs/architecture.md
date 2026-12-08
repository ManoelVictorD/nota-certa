# Arquitetura — nota-certa

## Visão geral

App desktop (Tauri v2) de validação offline de XML de NF-e/NFC-e, 100%
local. Um único usuário, sem conta, sem servidor, sem nuvem, sem telemetria.
Os XMLs nunca saem da máquina.

```
┌─────────────────────────────────────────────────────────────────┐
│  Front-end React (webview Tauri)                                │
│  App · NotaCard · seletor de pasta/arquivos · filtros · export  │
│  → chama comandos Tauri (IPC) — nunca lê arquivo nem valida     │
│    sozinho no modo desktop; no modo navegador usa o validador   │
│    TypeScript (espelho do Rust)                                 │
└──────────────────────┬──────────────────────────────────────────┘
                       │ invoke (3 comandos validados)
┌──────────────────────┴──────────────────────────────────────────┐
│  Comandos Tauri — src-tauri/src/lib.rs                          │
│  info_tabelas · validar_pasta · validar_xml_texto               │
│  (validação de entrada: caminho ≤ 4096, nome ≤ 255, sem         │
│   separador de caminho; erros genéricos em pt-BR)               │
└──────────────────────┬──────────────────────────────────────────┘
                       │
┌──────────────────────┴──────────────────────────────────────────┐
│  Núcleo Rust — src-tauri/core/src/ (biblioteca pura, sem UI)    │
│  parser.rs    — quick-xml, sem expansão de entidade, recusa    │
│                 XML truncado (elemento aberto no EOF)           │
│  validator.rs — regras NT 2025.002 (IBSCBS, CST, cClassTrib)    │
│  tables.rs    — tabelas oficiais embarcadas (JSON versionado)   │
│  scanner.rs   — varredura de pasta com limites (500 / 5 MB /    │
│                 8 níveis, symlink contido na raiz, só leitura) │
│  report.rs    — CSV (separador ;) e HTML autossuficiente, com   │
│                 escape + neutralização de fórmula de planilha  │
│  model.rs     — tipos serializáveis compartilhados com a UI     │
└──────────────────────┬──────────────────────────────────────────┘
                       │ só leitura; relatório com nome do arquivo
┌──────────────────────┴──────────────────────────────────────────┐
│  Disco local — pasta de XMLs do usuário (nunca modificada)      │
│  src/data/tabelas-ibs-cbs.json — única fonte de verdade das     │
│  tabelas (lida em tempo de compilação pelo Rust, importada      │
│  pelo TypeScript)                                               │
└─────────────────────────────────────────────────────────────────┘
```

## Decisões (ADRs)

### 1. Tauri v2 + Rust + React

Desktop multiplataforma (Windows/macOS/Linux) com binário pequeno e
webview do sistema — em vez de Electron (pesado) ou app nativo por SO
(três bases de código). O núcleo de validação é Rust; a UI é React.

### 2. Núcleo puro separado do app Tauri

`src-tauri/core/` é uma biblioteca Rust sem dependência de UI: o validador,
o parser, o scanner e o relatório são testáveis com `cargo test` sem subir
a interface gráfica. O app Tauri (`src-tauri/src/lib.rs`) é só uma camada
fina de comandos sobre o núcleo.

### 3. Validador TypeScript espelho (modo navegador)

O front-end tem um validador TypeScript com as mesmas regras e os mesmos
códigos de achado do Rust, usado só no modo demonstração (`npm run dev`).
A paridade é travada por testes: os mesmos fixtures passam nos dois lados
(`src-tauri/core/tests/validator.rs` e `tests/validator.test.ts`).

### 4. Tabelas oficiais embarcadas, versionadas

Um único JSON (`src/data/tabelas-ibs-cbs.json`) é a fonte de verdade —
lido em tempo de compilação pelo Rust e importado pelo TypeScript. Não há
download automático: o Portal da Conformidade Fácil não publica as tabelas
num endpoint estável legível por máquina, e aplicar tabela sem conferência
humana seria pior que a tabela atual. O comando `npm run tabelas:checar`
trava a consistência no CI (18 CST, coerência cClassTrib↔CST).

### 5. Subconjunto verificado de cClassTrib — aviso, nunca erro

Só entram na tabela embarcada códigos cuja descrição foi conferida contra
a fonte (31 dos 173). Um cClassTrib fora da lista gera aviso pedindo
conferência no Portal — o validador não pode reprovar o que não conhece.

### 6. Falha fechada em todo parse e validação

XML malformado, truncado, com entidade ou fora do leiaute vira reprovação
com código estável — nunca aprovação parcial e nunca exceção não tratada.
Erro em check de autorização/validação/transação resulta em negação
(OWASP A10:2025).

### 7. Relatório seguro por construção

O HTML escapa todo conteúdo vindo do XML; o CSV neutraliza injeção de
fórmula de planilha; o relatório mostra só o nome do arquivo, nunca o
caminho completo.
