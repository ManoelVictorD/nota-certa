//! Exportação do relatório da varredura em CSV e em HTML autossuficiente.
//!
//! O HTML é um único arquivo, sem recurso externo (sem CDN, sem fonte
//! externa), com o CSS embutido — pode ser aberto offline e impresso.
//! Todo conteúdo vindo do XML é escapado antes de entrar no HTML/CSV.

use crate::model::{ScanResultado, StatusNota};

fn status_texto(status: StatusNota) -> &'static str {
    match status {
        StatusNota::Aprovada => "Aprovada",
        StatusNota::ComAvisos => "Com avisos",
        StatusNota::Reprovada => "Reprovada",
    }
}

fn escapar_html(texto: &str) -> String {
    texto
        .replace('&', "&amp;")
        .replace('<', "&lt;")
        .replace('>', "&gt;")
        .replace('"', "&quot;")
        .replace('\'', "&#39;")
}

fn campo_csv(valor: &str) -> String {
    // Neutraliza injeção de fórmula de planilha: um campo vindo do XML
    // (ex.: nome do emitente) que comece com `=`, `+`, `-` ou `@` seria
    // executado como fórmula ao abrir o CSV no Excel/LibreOffice.
    let neutro = match valor.trim_start().chars().next() {
        Some('=') | Some('+') | Some('-') | Some('@') | Some('|') | Some('\t') | Some('\r') => {
            format!("'{valor}")
        }
        _ => valor.to_string(),
    };
    if neutro.contains([';', '"', '\n', '\r']) {
        format!("\"{}\"", neutro.replace('"', "\"\""))
    } else {
        neutro
    }
}

/// Relatório em CSV (separador `;`, padrão pt-BR). Uma linha por achado;
/// notas sem achados geram uma linha com o status.
pub fn para_csv(scan: &ScanResultado) -> String {
    let mut linhas: Vec<String> = vec![
        "arquivo;chave;modelo;numero;emitente;crt;status;item;campo;severidade;codigo;mensagem;sugestao;regra"
            .to_string(),
    ];
    for nota in &scan.notas {
        let base = [
            campo_csv(&nota.arquivo),
            campo_csv(nota.chave.as_deref().unwrap_or("")),
            campo_csv(nota.modelo.as_deref().unwrap_or("")),
            campo_csv(nota.numero.as_deref().unwrap_or("")),
            campo_csv(nota.emitente.as_deref().unwrap_or("")),
            campo_csv(nota.crt.as_deref().unwrap_or("")),
            status_texto(nota.status).to_string(),
        ]
        .join(";");
        let mut emitiu_linha = false;
        for issue in &nota.issues {
            emitiu_linha = true;
            linhas.push(format!(
                "{base};;{};{};{};{};{};{}",
                campo_csv(&issue.campo),
                match issue.severidade {
                    crate::model::Severidade::Erro => "erro",
                    crate::model::Severidade::Aviso => "aviso",
                },
                issue.codigo,
                campo_csv(&issue.mensagem),
                campo_csv(&issue.sugestao),
                issue.regra.as_deref().unwrap_or(""),
            ));
        }
        for item in &nota.itens {
            for issue in &item.issues {
                emitiu_linha = true;
                linhas.push(format!(
                    "{base};{};{};{};{};{};{};{}",
                    item.n_item,
                    campo_csv(&issue.campo),
                    match issue.severidade {
                        crate::model::Severidade::Erro => "erro",
                        crate::model::Severidade::Aviso => "aviso",
                    },
                    issue.codigo,
                    campo_csv(&issue.mensagem),
                    campo_csv(&issue.sugestao),
                    issue.regra.as_deref().unwrap_or(""),
                ));
            }
        }
        if !emitiu_linha {
            linhas.push(format!("{base};;;;;;;;"));
        }
    }
    linhas.join("\r\n") + "\r\n"
}

/// Relatório em HTML autossuficiente (CSS embutido, sem recursos externos).
pub fn para_html(scan: &ScanResultado, versao_tabelas: &str) -> String {
    let mut corpo = String::new();
    for nota in &scan.notas {
        let classe = match nota.status {
            StatusNota::Aprovada => "ok",
            StatusNota::ComAvisos => "aviso",
            StatusNota::Reprovada => "erro",
        };
        corpo.push_str(&format!(
            "<section class=\"nota {classe}\"><header><h2>{}</h2><span class=\"badge {}\">{}</span></header>",
            escapar_html(&nota.arquivo),
            classe,
            status_texto(nota.status)
        ));
        corpo.push_str("<dl>");
        let meta = [
            ("Chave", nota.chave.as_deref().unwrap_or("—")),
            ("Modelo", nota.modelo.as_deref().unwrap_or("—")),
            ("Número", nota.numero.as_deref().unwrap_or("—")),
            ("Emissão", nota.dh_emi.as_deref().unwrap_or("—")),
            ("Emitente", nota.emitente.as_deref().unwrap_or("—")),
            ("CRT", nota.crt.as_deref().unwrap_or("—")),
        ];
        for (rotulo, valor) in meta {
            corpo.push_str(&format!(
                "<div><dt>{}</dt><dd>{}</dd></div>",
                rotulo,
                escapar_html(valor)
            ));
        }
        corpo.push_str("</dl>");
        if !nota.issues.is_empty() || nota.itens.iter().any(|i| !i.issues.is_empty()) {
            corpo.push_str("<table><thead><tr><th>Item</th><th>Campo</th><th>Severidade</th><th>Código</th><th>O que está errado</th><th>O que corrigir</th></tr></thead><tbody>");
            for issue in &nota.issues {
                corpo.push_str(&linha_html(None, issue));
            }
            for item in &nota.itens {
                for issue in &item.issues {
                    corpo.push_str(&linha_html(Some(item.n_item), issue));
                }
            }
            corpo.push_str("</tbody></table>");
        } else {
            corpo.push_str("<p class=\"sem-achados\">Nenhum achado — grupo IBSCBS, CST e cClassTrib conferidos.</p>");
        }
        corpo.push_str("</section>");
    }

    format!(
        r#"<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<title>nota-certa — Relatório de validação de NF-e/NFC-e</title>
<style>
:root{{--petroleo:#164E63;--coral:#F97316;--branco:#FFFFFF;--fundo:#F4F7F8;--texto:#1F2A33;--muted:#5B6B76;--verde:#15803D;--amber:#B45309;--vermelho:#B91C1C;}}
*{{box-sizing:border-box}}
body{{margin:0;background:var(--fundo);color:var(--texto);font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;line-height:1.5}}
header.topo{{background:var(--petroleo);color:var(--branco);padding:28px 32px}}
header.topo h1{{margin:0;font-size:28px;letter-spacing:.02em}}
header.topo h1 span{{color:var(--coral)}}
header.topo p{{margin:6px 0 0;opacity:.9;max-width:900px}}
.resumo{{display:flex;gap:12px;flex-wrap:wrap;padding:20px 32px}}
.cartao{{background:var(--branco);border:1px solid #D9E2E6;border-radius:10px;padding:14px 18px;min-width:150px}}
.cartao b{{display:block;font-size:26px;color:var(--petroleo)}}
.cartao span{{color:var(--muted);font-size:13px}}
.cartao.erro b{{color:var(--vermelho)}}
.cartao.aviso b{{color:var(--amber)}}
main{{padding:0 32px 32px}}
.nota{{background:var(--branco);border:1px solid #D9E2E6;border-left:6px solid var(--verde);border-radius:10px;padding:18px 20px;margin-bottom:16px}}
.nota.aviso{{border-left-color:var(--amber)}}
.nota.erro{{border-left-color:var(--vermelho)}}
.nota header{{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap}}
.nota h2{{margin:0;font-size:17px;word-break:break-all}}
.badge{{font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:.05em;padding:4px 10px;border-radius:999px;background:#DCFCE7;color:var(--verde)}}
.badge.aviso{{background:#FEF3C7;color:var(--amber)}}
.badge.erro{{background:#FEE2E2;color:var(--vermelho)}}
dl{{display:flex;flex-wrap:wrap;gap:8px 28px;margin:12px 0 0}}
dl div{{display:flex;gap:6px}}
dt{{font-weight:700;color:var(--muted)}}
dd{{margin:0}}
table{{width:100%;border-collapse:collapse;margin-top:14px;font-size:14px}}
th,td{{text-align:left;padding:8px 10px;border-bottom:1px solid #E5EDEF;vertical-align:top}}
th{{background:var(--petroleo);color:var(--branco);font-size:12px;text-transform:uppercase;letter-spacing:.04em}}
td.sev-erro{{color:var(--vermelho);font-weight:700}}
td.sev-aviso{{color:var(--amber);font-weight:700}}
.sem-achados{{color:var(--verde);font-weight:600;margin:12px 0 0}}
footer{{padding:0 32px 32px;color:var(--muted);font-size:13px}}
footer strong{{color:var(--texto)}}
@media print{{body{{background:#fff}}header.topo{{padding:16px 20px}}.resumo,main,footer{{padding-left:20px;padding-right:20px}}.nota{{break-inside:avoid}}}}
</style>
</head>
<body>
<header class="topo"><h1>nota<span>-</span>certa</h1><p>Relatório de validação de XML de NF-e/NFC-e — grupo IBSCBS, CST e cClassTrib (NT 2025.002). Tabelas oficiais embarcadas, versão {versao_tabelas}.</p></header>
<section class="resumo">
<div class="cartao"><b>{}</b><span>arquivos validados</span></div>
<div class="cartao"><b>{}</b><span>aprovadas</span></div>
<div class="cartao aviso"><b>{}</b><span>com avisos</span></div>
<div class="cartao erro"><b>{}</b><span>reprovadas</span></div>
<div class="cartao erro"><b>{}</b><span>erros</span></div>
<div class="cartao aviso"><b>{}</b><span>avisos</span></div>
</section>
<main>{corpo}</main>
<footer><p><strong>Ressalva:</strong> validar não é garantir aceitação pela SEFAZ. Este relatório confere leiaute e tabelas antes da emissão; a SEFAZ aplica outras regras e o estado do cadastro do emitente. Em caso de dúvida sobre o enquadramento tributário, <strong>confirme com o seu contador</strong>.</p><p>Gerado localmente pelo nota-certa — os XMLs nunca saíram da máquina.</p></footer>
</body>
</html>"#,
        scan.resumo.total_arquivos,
        scan.resumo.aprovadas,
        scan.resumo.com_avisos,
        scan.resumo.reprovadas,
        scan.resumo.total_erros,
        scan.resumo.total_avisos,
    )
}

fn linha_html(n_item: Option<u32>, issue: &crate::model::Issue) -> String {
    let (classe, rotulo) = match issue.severidade {
        crate::model::Severidade::Erro => ("sev-erro", "Erro"),
        crate::model::Severidade::Aviso => ("sev-aviso", "Aviso"),
    };
    let regra = issue
        .regra
        .as_deref()
        .map(|r| format!(" <small>({r})</small>"))
        .unwrap_or_default();
    format!(
        "<tr><td>{}</td><td><code>{}</code></td><td class=\"{classe}\">{rotulo}</td><td>{}{}</td><td>{}</td><td>{}</td></tr>",
        n_item.map(|n| n.to_string()).unwrap_or_else(|| "—".to_string()),
        escapar_html(&issue.campo),
        escapar_html(&issue.codigo),
        regra,
        escapar_html(&issue.mensagem),
        escapar_html(&issue.sugestao),
    )
}
