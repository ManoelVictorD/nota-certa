# Política de Segurança — nota-certa

## Como reportar uma vulnerabilidade

**Não abra uma issue pública** para vulnerabilidade de segurança.

Reporte por e-mail para **victorduarterabelo@gmail.com** com o assunto
`[nota-certa] vulnerabilidade`, descrevendo:

1. O que você encontrou e onde (arquivo/linha, versão);
2. Como reproduzir (passo a passo);
3. O impacto que você avalia.

**Prazo de resposta:** até 5 dias úteis para o primeiro retorno.
**Prazo de correção:** vulnerabilidade crítica (P0) em até 24 h após a
confirmação; alta (P1) na próxima janela de trabalho. O reporte é
reconhecido no CHANGELOG (se você quiser) e nunca gera retaliação.

## O que este projeto faz com os seus dados

- **Nada sai da sua máquina.** O app não tem conta, não tem servidor, não
  tem nuvem e não tem telemetria. Não há analytics, não há envio de erro
  para terceiros, não há atualização automática que telefone para casa.
- **Seus XMLs de NF-e/NFC-e são lidos localmente** (só leitura — nenhum
  arquivo é modificado) e validados no núcleo Rust. O relatório mostra só
  o **nome** do arquivo, nunca o caminho completo.
- **As tabelas oficiais (CST/cClassTrib) são embarcadas** no app (arquivo
  de dados versionado, `src/data/tabelas-ibs-cbs.json`). Não há download
  automático de tabela — a atualização é conferida manualmente (ver
  `scripts/update-tabelas.mjs`).
- **O relatório exportado (HTML/CSV)** contém os dados das notas validadas
  (chave, emitente, achados). Ele é salvo onde **você** escolher — guarde-o
  onde você confia; quem tiver o arquivo, lê os dados das notas.

## O que este projeto NÃO protege

Ver `THREAT-MODEL.md` — a lista honesta: o app não garante aceitação pela
SEFAZ, não substitui o contador e não protege contra XML gerado errado na
origem (ele só aponta o erro). Leia antes de confiar a sua emissão a
qualquer software, incluindo este.

## Dependências e auditoria

- O CI roda, a cada push: Gitleaks (histórico completo), `cargo audit` +
  `npm audit --audit-level=high` (bloqueantes), Trivy (filesystem),
  Semgrep (SAST, ERROR bloqueia, SARIF enviado ao code scanning) e
  dependency review em PRs.
- Dependabot alerts + security updates habilitados; secret scanning +
  push protection habilitados no repositório.
- Todas as Actions do CI são fixadas por SHA.
