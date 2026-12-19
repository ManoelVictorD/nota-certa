# nota-certa

> **Validador offline de XML de NF-e/NFC-e — grupo IBS/CBS, CST e cClassTrib (NT 2025.002).**
> A nota errada é pega antes de emitir, não na rejeição. Os XMLs nunca saem da sua máquina.

A partir de 03/08/2026 a NF-e/NFC-e precisa do grupo IBS/CBS (NT 2025.002).
CST errado, cClassTrib errado ou grupo ausente = nota rejeitada (regra
UB12-10, rejeição 1115) = operação parada, com o cliente esperando.

O **nota-certa** valida uma pasta inteira de XMLs, offline, antes de emitir:
para cada nota, mostra o campo exato a corrigir (`det[1]/imposto/IBSCBS/CST`),
o motivo e a sugestão — e exporta o relatório em HTML (para enviar ao
contador) ou CSV (para planilha).

> **⚠️ Atenção: validar não garante aceitação pela SEFAZ.** Este app confere
> leiaute e tabelas antes da emissão; a SEFAZ aplica outras regras e o estado
> do cadastro do emitente. Em caso de dúvida sobre o enquadramento
> tributário, **confirme com o seu contador**.

## Captura de tela

![Captura de tela da interface do projeto](tests/visual/baselines/desktop-1440.png)

## A dor (validada — 6 perguntas)

1. **Quem paga:** contador, emissor de NF-e, dono de comércio/empresa que emite nota fiscal.
2. **Qual dor:** "emitimos a nota e ela voltou rejeitada por CST/cClassTrib errado — a operação parou com o cliente esperando."
3. **O que ele usa hoje:** conferência online de uma nota por vez (ex.: RR Arena "Conferir") ou conferência manual no XML.
4. **Quanto vale resolver:** uma nota rejeitada é operação parada, cliente esperando e retrabalho de emissão — o preço é a parada.
5. **Como ele descobre:** busca por "validar XML NF-e IBS CBS" e indicação do contador.
6. **Menor entregável que prova o valor:** arrastar a pasta de XMLs e ver, em segundos, quais notas reprovam e qual campo corrigir — sem enviar nada para lugar nenhum.

## Como funciona

1. **Escolha a pasta** com os XMLs de NF-e (modelo 55) ou NFC-e (modelo 65) — ou arquivos avulsos, ou um exemplo sintético para testar.
2. **O app valida cada nota** (núcleo Rust, 100% offline):
   - presença do grupo `det/imposto/IBSCBS` (erro para CRT 3 — Regime Normal, obrigatório a partir de 03/08/2026; aviso para CRT 1/2/4 — Simples Nacional/MEI, obrigatório a partir de 04/01/2027);
   - CST com exatamente 3 dígitos, presente na tabela oficial de 18 códigos (CST 220 encerrado em 01/01/2026 é aviso);
   - cClassTrib com exatamente 6 dígitos, com os 3 primeiros repetindo o CST;
   - vBC presente e válido nos CSTs que carregam valores.
3. **Corrija o que apontar**: cada achado mostra o campo, o código estável (ex.: `E_CST_FORMATO`), a regra da NT 2025.002 quando aplicável e a sugestão.
4. **Exporte o relatório** em HTML ou CSV. O relatório mostra só o nome do arquivo, nunca o caminho completo.

## O que o app valida — e o que NÃO faz

| Valida | Não faz |
|---|---|
| Grupo IBSCBS presente por item | Emitir nota fiscal |
| CST (3 dígitos, tabela oficial de 18) | Transmitir à SEFAZ |
| cClassTrib (6 dígitos, coerente com o CST) | Calcular imposto ou alíquota |
| vBC presente e válido nos CSTs que carregam valores | Substituir o contador |
| Modelo 55/65, chave, número, CRT do emitente | Garantir aceitação pela SEFAZ |

**Tabelas oficiais embarcadas:** CST completo (18 códigos) e cClassTrib como
subconjunto verificado (31 dos 173 códigos oficiais, descrições conferidas
contra a fonte em 2026-12-07). Um cClassTrib fora da lista embarcada gera
**aviso, nunca erro** — a tabela oficial muda e o validador não pode
reprovar o que não conhece. Fonte: Informe Técnico 2025.002 (Portal Nacional
da NF-e / Portal da Conformidade Fácil — SVRS), versão v1.70/v1.71. Atualize
com `npm run tabelas:atualizar` (ver `scripts/update-tabelas.mjs`).

## Segurança

- **Zero rede.** O app não faz nenhuma requisição — não há o que interceptar. Os XMLs nunca saem da máquina.
- **Parser sem XXE.** XML com `<!ENTITY` é recusado antes do parse; o parser não expande entidades externas.
- **Sem path traversal.** A varredura é só leitura, com limites (500 XMLs, 5 MB por arquivo, 8 níveis de subpasta); links simbólicos para fora da pasta são ignorados; o relatório nunca expõe o caminho completo.
- **Erros genéricos.** Sem stack trace, sem caminho interno (baseline A8).
- **Relatório seguro.** Conteúdo do XML é escapado no HTML; campos que começam com `=`, `+`, `-` ou `@` são neutralizados no CSV (sem injeção de fórmula de planilha).
- Leia `THREAT-MODEL.md` antes de confiar: a lista honesta do que o app protege e do que não protege.
- **Canary token (A49):** tripwire de detecção — https://canarytokens.com/static/stuff/4unuwnuchvv27q997gley7lcq/contact.php — se alguém acessar essa URL, um alerta vai para o e-mail de monitoramento do mantenedor.
## Como rodar

### Pré-requisitos

- Node.js ≥ 24.24.0 e npm
- Rust estável (`rustup`)
- Linux: `libwebkit2gtk-4.1-dev libappindicator3-dev librsvg2-dev patchelf` (o CI instala sozinho)

### Desenvolvimento

```bash
npm ci
npm run tauri -- dev
```

### Testar a UI no navegador (modo demonstração)

```bash
npm run dev
```

Abre em `http://localhost:1420`. O modo demo valida os arquivos no navegador
com o validador TypeScript (espelho do Rust) — **só para testar a interface**.
A tela avisa que está no modo demonstração.

### Build do app + instaladores

```bash
npm run tauri -- build
# instaladores em src-tauri/target/release/bundle/ (.deb/.rpm/.AppImage no Linux, .msi no Windows, .dmg no macOS)
```

> **Nota sobre o AppImage em VMs sem FUSE:** o bundle AppImage usa o
> `linuxdeploy`, que monta AppImages via FUSE. Em VMs/contêineres sem o
> módulo FUSE, rode com `APPIMAGE_EXTRACT_AND_RUN=1` e, se o empacotador
> reclamar de permissões (umask restritivo), aplique
> `chmod -R a+rX` no `AppDir` gerado e re-execute o `linuxdeploy`
> manualmente — em 08/12/2026 esse caminho gerou o `.AppImage` localmente
> sem FUSE. O CI do GitHub Actions (com FUSE) gera os três bundles sem
> esse problema.

## Como testar

```bash
# Núcleo Rust (validador, parser, scanner, relatório): 17 testes
cargo test --manifest-path src-tauri/core/Cargo.toml

# App Tauri (comandos, validação de entrada): 4 testes
cargo test --manifest-path src-tauri/Cargo.toml

# Front-end (Vitest): validador TS, relatório e teste adversário
npm test

# Lint + tipos + formatação
npm run lint
npm run typecheck
cargo fmt --manifest-path src-tauri/Cargo.toml --all -- --check
cargo fmt --manifest-path src-tauri/core/Cargo.toml --all -- --check
cargo clippy --manifest-path src-tauri/Cargo.toml --all-targets -- -D warnings

# Tabelas oficiais embarcadas
npm run tabelas:checar
```

Os fixtures em `fixtures/` são **dados sintéticos de exemplo** (empresa
fictícia "Empresa Exemplo LTDA", CNPJ e chave fictícios) — nenhum dado real.

## Roadmap

- [ ] Tabela completa de cClassTrib (173 códigos) quando houver conferência total contra a fonte oficial
- [ ] Validação de CST 400/410 com grupo de desoneração (valores de vBC específicos)
- [ ] Importação da tabela oficial por arquivo do usuário (sem depender de download)
- [ ] Modo de comparação entre duas pastas (antes/depois da correção)
- [ ] Assinatura dos instaladores (ver exceção no THREAT-MODEL.md)

## Licença

MIT — ver `LICENSE`.


Matriz de camadas de testes (baseline A65): [docs/MATRIZ-TESTES.md](docs/MATRIZ-TESTES.md).

## Como usar

```bash
npm ci --ignore-scripts
npm run dev
```

Testes: rode a suíte do repositório antes de qualquer mudança (comando no `package.json`/CI). Contribuição: veja `CONTRIBUTING.md`.
