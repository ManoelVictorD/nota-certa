// Relatório em CSV e HTML — espelho do núcleo Rust
// (`src-tauri/core/src/report.rs`). O HTML é um único arquivo, sem recurso
// externo (sem CDN, sem fonte externa), com o CSS embutido — pode ser aberto
// offline e impresso. Todo conteúdo vindo do XML é escapado antes de entrar
// no HTML/CSV, e campos que começam com `=`, `+`, `-` ou `@` são
// neutralizados para não virarem fórmula de planilha.

import type { Issue, ScanResultado, StatusNota } from "./types";

/** dhEmi ISO (2026-12-07T10:00:00-03:00) vira data/hora pt-BR na tela e no relatório. */
export function formatarEmissao(dhEmi: string | null | undefined): string {
  if (!dhEmi) return "—";
  const d = new Date(dhEmi);
  if (Number.isNaN(d.getTime())) return dhEmi;
  return d.toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" });
}

function statusTexto(status: StatusNota): string {
  if (status === "Aprovada") return "Aprovada";
  if (status === "ComAvisos") return "Com avisos";
  return "Reprovada";
}

export function escaparHtml(texto: string): string {
  return texto
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function campoCsv(valor: string): string {
  const aparado = valor.trimStart();
  const neutro =
    aparado.length > 0 && ["=", "+", "-", "@", "|", "\t", "\r"].includes(aparado[0])
      ? `'${valor}`
      : valor;
  if (/[;"\n\r]/.test(neutro)) {
    return `"${neutro.replaceAll('"', '""')}"`;
  }
  return neutro;
}

/** Relatório em CSV (separador `;`, padrão pt-BR). Uma linha por achado. */
export function paraCsv(scan: ScanResultado): string {
  const linhas: string[] = [
    "arquivo;chave;modelo;numero;emitente;crt;status;item;campo;severidade;codigo;mensagem;sugestao;regra",
  ];
  for (const nota of scan.notas) {
    const base = [
      campoCsv(nota.arquivo),
      campoCsv(nota.chave ?? ""),
      campoCsv(nota.modelo ?? ""),
      campoCsv(nota.numero ?? ""),
      campoCsv(nota.emitente ?? ""),
      campoCsv(nota.crt ?? ""),
      statusTexto(nota.status),
    ].join(";");
    let emitiuLinha = false;
    const linhaIssue = (item: number | "", issue: Issue): string =>
      `${base};${item};${campoCsv(issue.campo)};${issue.severidade};${issue.codigo};${campoCsv(issue.mensagem)};${campoCsv(issue.sugestao)};${issue.regra ?? ""}`;
    for (const issue of nota.issues) {
      emitiuLinha = true;
      linhas.push(linhaIssue("", issue));
    }
    for (const item of nota.itens) {
      for (const issue of item.issues) {
        emitiuLinha = true;
        linhas.push(linhaIssue(item.n_item, issue));
      }
    }
    if (!emitiuLinha) {
      linhas.push(`${base};;;;;;;;`);
    }
  }
  return `${linhas.join("\r\n")}\r\n`;
}

function linhaHtml(nItem: number | null, issue: Issue): string {
  const classe = issue.severidade === "erro" ? "sev-erro" : "sev-aviso";
  const rotulo = issue.severidade === "erro" ? "Erro" : "Aviso";
  const regra = issue.regra ? ` <small>(${escaparHtml(issue.regra)})</small>` : "";
  return `<tr><td>${nItem ?? "—"}</td><td><code>${escaparHtml(issue.campo)}</code></td><td class="${classe}">${rotulo}</td><td>${escaparHtml(issue.codigo)}${regra}</td><td>${escaparHtml(issue.mensagem)}</td><td>${escaparHtml(issue.sugestao)}</td></tr>`;
}

/** Relatório em HTML autossuficiente (CSS embutido, sem recursos externos). */
export function paraHtml(scan: ScanResultado, versaoTabelas: string): string {
  let corpo = "";
  for (const nota of scan.notas) {
    const classe =
      nota.status === "Aprovada"
        ? "ok"
        : nota.status === "ComAvisos"
          ? "aviso"
          : "erro";
    corpo += `<section class="nota ${classe}"><header><h2>${escaparHtml(nota.arquivo)}</h2><span class="badge ${classe}">${statusTexto(nota.status)}</span></header>`;
    corpo += "<dl>";
    const meta: Array<[string, string]> = [
      ["Chave", nota.chave ?? "—"],
      ["Modelo", nota.modelo ?? "—"],
      ["Número", nota.numero ?? "—"],
      ["Emissão", formatarEmissao(nota.dh_emi)],
      ["Emitente", nota.emitente ?? "—"],
      ["CRT", nota.crt ?? "—"],
    ];
    for (const [rotulo, valor] of meta) {
      corpo += `<div><dt>${rotulo}</dt><dd>${escaparHtml(valor)}</dd></div>`;
    }
    corpo += "</dl>";
    const linhas: string[] = [];
    for (const issue of nota.issues) linhas.push(linhaHtml(null, issue));
    for (const item of nota.itens) {
      for (const issue of item.issues) linhas.push(linhaHtml(item.n_item, issue));
    }
    if (linhas.length === 0) {
      corpo += `<p class="sem-achados">Sem achados — CST, cClassTrib e grupo IBSCBS conferidos.</p>`;
    } else {
      corpo += `<table><thead><tr><th>Item</th><th>Campo</th><th>Severidade</th><th>Código</th><th>O que está errado</th><th>O que corrigir</th></tr></thead><tbody>${linhas.join("")}</tbody></table>`;
    }
    corpo += "</section>";
  }
  return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<title>nota-certa — relatório de validação</title>
<style>
:root{--verde:#14532d;--verde-escuro:#0b2e18;--creme:#f7f1e6;--cobre:#b45309;--texto:#1f2a24;--muted:#5b6b60;--vermelho:#b91c1c;--branco:#fff}
*{box-sizing:border-box}
body{margin:0;font-family:-apple-system,"Segoe UI",Roboto,Arial,sans-serif;background:var(--creme);color:var(--texto)}
header.topo{background:var(--verde-escuro);color:var(--creme);padding:28px 32px}
header.topo h1{margin:0;font-size:28px}header.topo h1 span{color:#d97706}
header.topo p{margin:8px 0 0;color:#cbd5ce}
section.resumo{display:flex;flex-wrap:wrap;gap:12px;padding:24px 32px 0}
.cartao{background:var(--branco);border:1px solid #e5e0d3;border-radius:12px;padding:14px 18px;min-width:140px}
.cartao b{display:block;font-size:26px;color:var(--verde)}
.cartao.aviso b{color:var(--cobre)}.cartao.erro b{color:var(--vermelho)}
.cartao span{font-size:13px;color:var(--muted)}
main{padding:24px 32px}
.nota{background:var(--branco);border:1px solid #e5e0d3;border-left:6px solid var(--verde);border-radius:12px;padding:18px 22px;margin-bottom:16px}
.nota.aviso{border-left-color:var(--cobre)}.nota.erro{border-left-color:var(--vermelho)}
.nota header{display:flex;justify-content:space-between;align-items:center;gap:12px}
.nota h2{margin:0;font-size:17px;overflow-wrap:anywhere}
.badge{font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:.05em;padding:4px 10px;border-radius:999px;background:#dcfce7;color:var(--verde)}
.badge.aviso{background:#ffedd5;color:var(--cobre)}.badge.erro{background:#fee2e2;color:var(--vermelho)}
dl{display:flex;flex-wrap:wrap;gap:8px 28px;margin:12px 0 0}
dl div{display:flex;gap:6px}dt{font-weight:700;color:var(--muted)}dd{margin:0}
table{width:100%;border-collapse:collapse;margin-top:14px;font-size:14px}
th,td{text-align:left;padding:8px 10px;border-bottom:1px solid #e5edef;vertical-align:top}
th{background:var(--verde-escuro);color:var(--branco);font-size:12px;text-transform:uppercase;letter-spacing:.04em}
td.sev-erro{color:var(--vermelho);font-weight:700}
td.sev-aviso{color:var(--cobre);font-weight:700}
.sem-achados{color:var(--verde);font-weight:600;margin:12px 0 0}
footer{padding:0 32px 32px;color:var(--muted);font-size:13px}
footer strong{color:var(--texto)}
@media print{body{background:#fff}header.topo{padding:16px 20px}.resumo,main,footer{padding-left:20px;padding-right:20px}.nota{break-inside:avoid}}
</style>
</head>
<body>
<header class="topo"><h1>nota<span>-</span>certa</h1><p>Relatório de validação de XML de NF-e/NFC-e — grupo IBSCBS, CST e cClassTrib (NT 2025.002). Tabelas oficiais embarcadas, versão ${escaparHtml(versaoTabelas)}.</p></header>
<section class="resumo">
<div class="cartao"><b>${scan.resumo.total_arquivos}</b><span>arquivos validados</span></div>
<div class="cartao"><b>${scan.resumo.aprovadas}</b><span>aprovadas</span></div>
<div class="cartao aviso"><b>${scan.resumo.com_avisos}</b><span>com avisos</span></div>
<div class="cartao erro"><b>${scan.resumo.reprovadas}</b><span>reprovadas</span></div>
<div class="cartao erro"><b>${scan.resumo.total_erros}</b><span>erros</span></div>
<div class="cartao aviso"><b>${scan.resumo.total_avisos}</b><span>avisos</span></div>
</section>
<main>${corpo}</main>
<footer><p><strong>Ressalva:</strong> validar não é garantir aceitação pela SEFAZ. Este relatório confere leiaute e tabelas antes da emissão; a SEFAZ aplica outras regras e o estado do cadastro do emitente. Em caso de dúvida sobre o enquadramento tributário, <strong>confirme com o seu contador</strong>.</p><p>Gerado localmente pelo nota-certa — os XMLs nunca saíram da máquina.</p></footer>
</body>
</html>`;
}

