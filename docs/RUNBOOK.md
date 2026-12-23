# Runbook de operação: nota-certa

Procedimento derivado do README, dos workflows em `.github/workflows/`
e de `docs/SLO.md` e `docs/ROLLBACK.md` deste repositório. Nada aqui
foi inventado: sem endpoint, contato ou etapa que o repositório não
tenha. A URL do canário de segurança nunca é acessada nem citada
neste roteiro.

## Escopo

Validador offline de XML de NF-e e NFC-e para o grupo IBS/CBS, CST e cClassTrib da NT 2025.002. Os XMLs nunca saem da máquina de quem usa. Validar não garante aceitação pela SEFAZ, como avisa o README; dúvida de enquadramento tributário é com o contador.

## Subida local

Pré-requisitos do README: Node.js 24.24.0 ou maior, Rust estável e, no Linux, as bibliotecas do WebKitGTK que o CI instala.

```bash
npm ci
npm run tauri -- dev
npm test
```

O build do aplicativo e dos instaladores é `npm run tauri -- build`. Em VM sem FUSE, o AppImage pede `APPIMAGE_EXTRACT_AND_RUN=1`, como registra o README.

## Publicação

Push na branch principal dispara `ci.yml`, `canary-trava.yml`, `elevacao-esp.yml`, `fuzz.yml`, `pre-commit.yml`, `scorecard.yml` e `secret-scan.yml`; `release.yml` cuida das releases e `atualiza-dados.yml` vigia as tabelas. Não há workflow de Pages neste repositório: o produto é o aplicativo desktop e a demonstração local da interface.
Não publique com CI vermelho.

## Saúde e verificação

Confira a interface abrindo com console limpo, um XML de exemplo sintético validando com o campo exato apontado e as tabelas dentro da validade pelo comando `npm run tabelas:checar`.
O `docs/SLO.md` pede demonstração e serviço disponíveis e íntegros,
com orçamento de erro mensal de 1% das verificações de uptime.
Falha de uptime só fecha com recuperação verificada, nunca por
silêncio.

## Incidente

- Achado errado numa nota: reproduza com o XML sintético ou com o arquivo do usuário sem sair da máquina, e confira CST, cClassTrib e vBC contra a tabela oficial antes de mexer na regra.
- Tabela vencida: atualize com fonte e data pelo fluxo de `atualiza-dados.yml` e registre no `CHANGELOG.md`.
- Roteiro geral em `docs/INCIDENT-RESPONSE.md`.
- Registre o observado, o commit em produção e o horário antes de
  corrigir. Correção entra pelo fluxo normal, com CI verde, nunca por
  edição direta no artefato publicado.
- Vulnerabilidade ou segredo exposto nunca vai para issue pública:
  siga o canal privado de `SECURITY.md`.

## Rollback

- Identifique a última release ou tag boa em GitHub Releases.
- Restaure o artefato dela: no Pages, redeploy do commit da tag; no
  serviço, a imagem ou o binário da release, sem tocar dado do
  usuário, conforme `docs/ROLLBACK.md`.
- Verifique depois: demonstração abrindo, console limpo e suíte
  verde no commit restaurado.
- Registre causa e correção no `CHANGELOG.md` antes de nova release.
- Exercite este roteiro a cada release maior, como pede
  `docs/ROLLBACK.md`.

## Contatos e papéis

- Mantenedor: conta `ManoelVictorD` no GitHub, dona do repositório.
- Dúvida de uso e bug: templates de issue do repositório, sem dado
  pessoal nem segredo, conforme `SUPPORT.md`.
- Segurança: somente o relato privado descrito em `SECURITY.md`.
- Não há plantão, telefone nem e-mail de suporte publicados neste
  repositório; não prometa prazo fora de `SUPPORT.md` e `docs/SLO.md`.
