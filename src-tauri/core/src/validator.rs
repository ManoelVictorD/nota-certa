//! Validador das regras do grupo IBSCBS (NT 2025.002).
//!
//! Regras implementadas (v1):
//!
//! | Código | Regra |
//! |---|---|
//! | `E_ENTIDADE_XML` | XML com `<!ENTITY` é recusado (XXE / billion laughs). |
//! | `E_ARQUIVO_GRANDE` | Arquivo acima de 5 MB é recusado. |
//! | `E_XML_MALFORMADO` | XML que não parseia. |
//! | `E_NAO_NFE` | Raiz diferente de `NFe`/`nfeProc`. |
//! | `E_MODELO` | Modelo diferente de 55 (NF-e) ou 65 (NFC-e). |
//! | `E_IBSCBS_AUSENTE` / `A_IBSCBS_AUSENTE` | Grupo `det/imposto/IBSCBS` ausente — erro para CRT 3 (regra UB12-10, rejeição 1115, obrigatória a partir de 03/08/2026); aviso para CRT 1/2/4 (obrigatória a partir de 04/01/2027). |
//! | `E_CST_AUSENTE` | `IBSCBS/CST` ausente. |
//! | `E_CST_FORMATO` | CST fora do formato de 3 dígitos. |
//! | `E_CST_DESCONHECIDO` | CST fora da tabela oficial de 18 códigos. |
//! | `A_CST_ENCERRADO` | CST 220 (encerrado em 01/01/2026, sem cClassTrib ativo). |
//! | `E_CCLASSTRIB_AUSENTE` | `IBSCBS/cClassTrib` ausente. |
//! | `E_CCLASSTRIB_FORMATO` | cClassTrib fora do formato de 6 dígitos. |
//! | `E_CCLASSTRIB_INCOERENTE` | Os 3 primeiros dígitos do cClassTrib não repetem o CST. |
//! | `A_CCLASSTRIB_NAO_TABELADO` | cClassTrib fora da lista embarcada (subconjunto verificado) — conferir no Portal da Conformidade Fácil. |
//! | `A_VBC_AUSENTE` | `vBC` ausente num CST que carrega valores. |
//! | `E_VBC_INVALIDO` | `vBC` não numérico ou negativo. |
//! | `E_MUITOS_ITENS` | Mais de 990 itens (limite da NF-e). |
//! | `A_CRT_AUSENTE` | CRT do emitente não informado — a obrigatoriedade do grupo não pôde ser graduada. |
//!
//! O que o validador NÃO faz (e diz que não faz): garantir aceitação pela
//! SEFAZ. Validar é conferir leiaute e tabelas antes de emitir; a SEFAZ
//! aplica ~280 regras e o estado do cadastro do emitente. Em caso de dúvida
//! sobre o enquadramento, confirme com o seu contador.

use crate::model::{Issue, ItemResultado, NotaResultado, StatusNota};
use crate::parser::{self, NotaParseada};
use crate::tables::Tabelas;

/// Limite de tamanho por arquivo XML (5 MB). Acima disso, recusa.
pub const TAMANHO_MAXIMO_XML_BYTES: usize = 5_000_000;
/// Limite de itens por nota (o leiaute da NF-e admite até 990).
pub const MAX_ITENS_POR_NOTA: usize = 990;

fn campo_item(n_item: u32, resto: &str) -> String {
    format!("det[{n_item}]/imposto/IBSCBS/{resto}")
}

/// Valida o conteúdo de UM arquivo XML. `arquivo` é só o nome (nunca o caminho).
pub fn validar_xml(xml: &str, arquivo: &str, tabelas: &Tabelas) -> NotaResultado {
    if xml.len() > TAMANHO_MAXIMO_XML_BYTES {
        return NotaResultado::falha(
            arquivo,
            Issue::erro(
                "E_ARQUIVO_GRANDE",
                arquivo,
                format!(
                    "o arquivo tem {} bytes, acima do limite de {} bytes por XML.",
                    xml.len(),
                    TAMANHO_MAXIMO_XML_BYTES
                ),
                "Divida a pasta em lotes menores ou confira se o arquivo é mesmo um XML de NF-e.",
                None,
            ),
        );
    }

    // Defesa em profundidade contra XXE / billion laughs: o quick-xml não
    // expande entidades externas, mas um XML com definição de entidade é
    // recusado antes mesmo do parse — nunca executar o que veio do arquivo.
    if xml.to_uppercase().contains("<!ENTITY") {
        return NotaResultado::falha(
            arquivo,
            Issue::erro(
                "E_ENTIDADE_XML",
                arquivo,
                "o XML contém definição de entidade (<!ENTITY) e foi recusado por segurança.",
                "Remova a definição de entidade do XML ou gere o arquivo novamente no emissor.",
                None,
            ),
        );
    }

    let nota = match parser::parse(xml) {
        Ok(n) => n,
        Err(e) => {
            let codigo = if e.mensagem.contains("não é um XML de NF-e") {
                "E_NAO_NFE"
            } else {
                "E_XML_MALFORMADO"
            };
            return NotaResultado::falha(
                arquivo,
                Issue::erro(
                    codigo,
                    arquivo,
                    e.mensagem,
                    "Abra o XML num editor e confira a estrutura, ou gere o arquivo novamente no emissor.",
                    None,
                ),
            );
        }
    };

    validar_nota(nota, arquivo, tabelas)
}

fn validar_nota(nota: NotaParseada, arquivo: &str, tabelas: &Tabelas) -> NotaResultado {
    let mut issues_nota: Vec<Issue> = Vec::new();
    // Campo duplicado no caminho absoluto: erro (14/12) — a segunda
    // ocorrência nunca sobrescreve a primeira.
    for campo in &nota.duplicados {
        issues_nota.push(Issue::erro(
            "E_CAMPO_DUPLICADO",
            campo.clone(),
            format!("campo {campo} repetido no XML — só a primeira ocorrência vale e a nota é reprovada."),
            "Remova o campo repetido e gere o XML novamente no emissor.",
            None,
        ));
    }

    // Modelo: a v1 cobre NF-e (55) e NFC-e (65).
    match nota.modelo.as_deref() {
        Some("55") | Some("65") => {}
        Some(outro) => issues_nota.push(Issue::erro(
            "E_MODELO",
            "ide/mod",
            format!("modelo {outro} não é NF-e (55) nem NFC-e (65)."),
            "A v1 valida apenas NF-e e NFC-e. Confira se o arquivo é mesmo uma nota fiscal eletrônica.",
            None,
        )),
        None => issues_nota.push(Issue::erro(
            "E_MODELO",
            "ide/mod",
            "campo ide/mod ausente — não foi possível identificar o modelo do documento.",
            "Confira se o XML está completo (grupo ide com o campo mod).",
            None,
        )),
    }

    // CRT do emitente decide a severidade da ausência do grupo IBSCBS.
    // CRT 3 (Regime Normal): obrigatório a partir de 03/08/2026 (UB12-10).
    // CRT 1/2/4 (Simples/MEI): obrigatório a partir de 04/01/2027.
    let crt = nota.crt.clone().unwrap_or_default();
    let crt_valido = matches!(crt.as_str(), "1" | "2" | "3" | "4");
    // CRT inválido não rebaixa a obrigatoriedade: fail-closed (erro).
    let grupo_obrigatorio = crt == "3" || (nota.crt.is_some() && !crt_valido);
    if nota.crt.is_some() && !crt_valido {
        issues_nota.push(Issue::erro(
            "E_CRT_INVALIDO",
            "emit/CRT",
            format!(
                "CRT \"{crt}\" inválido — os valores do leiaute são 1, 2, 3 ou 4. A obrigatoriedade do grupo IBSCBS foi tratada como erro."
            ),
            "Confira o CRT no cadastro do emitente (emit/CRT: 1, 2, 3 ou 4).",
            None,
        ));
    }
    if nota.itens.is_empty() {
        issues_nota.push(Issue::erro(
            "E_SEM_ITENS",
            "infNFe",
            "a nota não tem nenhum item (det) — documento sem itens não pode ser aprovado.",
            "Confira se o XML está completo, com os itens da operação.",
            None,
        ));
    }
    if nota.crt.is_none() {
        issues_nota.push(Issue::aviso(
            "A_CRT_AUSENTE",
            "emit/CRT",
            "CRT do emitente não informado — a obrigatoriedade do grupo IBSCBS foi tratada como aviso, não como erro.",
            "Confira o CRT no cadastro do emitente (emit/CRT: 1, 2, 3 ou 4).",
            None,
        ));
    }

    if nota.itens.len() > MAX_ITENS_POR_NOTA {
        issues_nota.push(Issue::erro(
            "E_MUITOS_ITENS",
            "infNFe",
            format!(
                "a nota tem {} itens, acima do limite de {} do leiaute da NF-e.",
                nota.itens.len(),
                MAX_ITENS_POR_NOTA
            ),
            "Divida a operação em mais de uma nota.",
            None,
        ));
    }

    let mut itens: Vec<ItemResultado> = Vec::new();
    for item in &nota.itens {
        itens.push(validar_item(item, grupo_obrigatorio, &crt, tabelas));
    }

    let status = if itens.iter().any(|i| {
        i.issues
            .iter()
            .any(|x| x.severidade == crate::model::Severidade::Erro)
    }) || issues_nota
        .iter()
        .any(|x| x.severidade == crate::model::Severidade::Erro)
    {
        StatusNota::Reprovada
    } else if itens.iter().any(|i| !i.issues.is_empty()) || !issues_nota.is_empty() {
        StatusNota::ComAvisos
    } else {
        StatusNota::Aprovada
    };

    NotaResultado {
        arquivo: arquivo.to_string(),
        chave: nota.chave,
        modelo: nota.modelo,
        numero: nota.numero,
        dh_emi: nota.dh_emi,
        emitente: nota.emitente,
        crt: nota.crt,
        status,
        issues: issues_nota,
        itens,
    }
}

fn validar_item(
    item: &crate::parser::ItemParseado,
    grupo_obrigatorio: bool,
    crt: &str,
    tabelas: &Tabelas,
) -> ItemResultado {
    let mut issues: Vec<Issue> = Vec::new();
    let n = item.n_item;

    if !item.tem_ibscbs {
        let campo = format!("det[{n}]/imposto/IBSCBS");
        if grupo_obrigatorio {
            issues.push(Issue::erro(
                "E_IBSCBS_AUSENTE",
                campo,
                format!(
                    "grupo IBSCBS ausente no item {n} — a nota será rejeitada (código 1115) para emitente do Regime Normal (CRT 3)."
                ),
                "Inclua o grupo IBSCBS no item, com CST e cClassTrib coerentes com a operação. Confirme com o seu contador.",
                Some("UB12-10".to_string()),
            ));
        } else {
            issues.push(Issue::aviso(
                "A_IBSCBS_AUSENTE",
                campo,
                format!(
                    "grupo IBSCBS ausente no item {n}. Para CRT {crt} (Simples Nacional/MEI) o grupo passa a ser obrigatório a partir de 04/01/2027 — antecipe a adequação."
                ),
                "Inclua o grupo IBSCBS no item, com CST e cClassTrib coerentes com a operação. Confirme com o seu contador.",
                Some("UB12-10".to_string()),
            ));
        }
        return ItemResultado {
            n_item: n,
            x_prod: item.x_prod.clone(),
            cst: None,
            cclass_trib: None,
            issues,
        };
    }

    // CST — 3 dígitos, presente na tabela oficial de 18 códigos.
    let cst_valido = match item.cst.as_deref() {
        None => {
            issues.push(Issue::erro(
                "E_CST_AUSENTE",
                campo_item(n, "CST"),
                format!("CST ausente no item {n}."),
                "Informe o CST do IBS/CBS (3 dígitos) no grupo IBSCBS do item.",
                Some("UB12-10".to_string()),
            ));
            None
        }
        Some(cst) => {
            if cst.len() != 3 || !cst.chars().all(|c| c.is_ascii_digit()) {
                issues.push(Issue::erro(
                    "E_CST_FORMATO",
                    campo_item(n, "CST"),
                    format!(
                        "CST \"{cst}\" fora do formato: o CST do IBS/CBS tem exatamente 3 dígitos."
                    ),
                    "Corrija o CST para 3 dígitos, conforme a tabela do Informe Técnico 2025.002.",
                    None,
                ));
                None
            } else {
                match tabelas.buscar_cst(cst) {
                    None => {
                        issues.push(Issue::erro(
                            "E_CST_DESCONHECIDO",
                            campo_item(n, "CST"),
                            format!("CST {cst} não consta na tabela oficial de 18 códigos do IBS/CBS (IT 2025.002)."),
                            "Confira o CST na tabela oficial (Portal da Conformidade Fácil) e corrija o enquadramento. Confirme com o seu contador.",
                            None,
                        ));
                        None
                    }
                    Some(entrada) => {
                        if !entrada.ativo {
                            issues.push(Issue::aviso(
                                "A_CST_ENCERRADO",
                                campo_item(n, "CST"),
                                format!("CST {cst} ({}) está ENCERRADO desde 01/01/2026 — não tem cClassTrib ativo.", entrada.nome),
                                "Troque o enquadramento por um CST vigente. Confirme com o seu contador.",
                                None,
                            ));
                        }
                        Some(entrada.clone())
                    }
                }
            }
        }
    };

    // cClassTrib — 6 dígitos, 3 primeiros iguais ao CST.
    match item.cclass_trib.as_deref() {
        None => {
            issues.push(Issue::erro(
                "E_CCLASSTRIB_AUSENTE",
                campo_item(n, "cClassTrib"),
                format!("cClassTrib ausente no item {n}."),
                "Informe o cClassTrib (6 dígitos) no grupo IBSCBS do item, conforme a hipótese legal da operação.",
                Some("UB12-10".to_string()),
            ));
        }
        Some(cc) => {
            if cc.len() != 6 || !cc.chars().all(|c| c.is_ascii_digit()) {
                issues.push(Issue::erro(
                    "E_CCLASSTRIB_FORMATO",
                    campo_item(n, "cClassTrib"),
                    format!("cClassTrib \"{cc}\" fora do formato: são exatamente 6 dígitos."),
                    "Corrija o cClassTrib para 6 dígitos, conforme a tabela do Informe Técnico 2025.002.",
                    None,
                ));
            } else {
                if let Some(cst) = item.cst.as_deref() {
                    if cst.len() == 3 && cst.chars().all(|c| c.is_ascii_digit()) && &cc[..3] != cst
                    {
                        issues.push(Issue::erro(
                            "E_CCLASSTRIB_INCOERENTE",
                            campo_item(n, "cClassTrib"),
                            format!(
                                "cClassTrib {cc} não pertence ao CST {cst}: os 3 primeiros dígitos do cClassTrib repetem o CST."
                            ),
                            format!("Use um cClassTrib que comece com {cst}, ou corrija o CST para {}.", &cc[..3]),
                            None,
                        ));
                    }
                }
                if tabelas.buscar_cclass_trib(cc).is_none() {
                    issues.push(Issue::aviso(
                        "A_CCLASSTRIB_NAO_TABELADO",
                        campo_item(n, "cClassTrib"),
                        format!(
                            "cClassTrib {cc} não consta na tabela embarcada (v{} — subconjunto verificado de 31 dos 173 códigos oficiais). Isso NÃO significa que o código seja inválido.",
                            tabelas.versao
                        ),
                        "Confira o código na tabela oficial vigente (Portal da Conformidade Fácil) e, se for o caso, atualize as tabelas do app (npm run tabelas:atualizar).",
                        None,
                    ));
                }
            }
        }
    }

    // vBC — esperado nos CSTs que carregam valores.
    if let Some(entrada) = &cst_valido {
        if entrada.exige_valores {
            match item.vbc.as_deref() {
                None => {
                    issues.push(Issue::aviso(
                        "A_VBC_AUSENTE",
                        campo_item(n, "vBC"),
                        format!(
                            "vBC ausente no item {n} — o CST {} ({}) carrega grupo de valores (base de cálculo).",
                            entrada.codigo, entrada.nome
                        ),
                        "Confira se o grupo IBSCBS do item está completo (vBC e alíquotas/valores do IBS e da CBS).",
                        None,
                    ));
                }
                Some(vbc) => {
                    // Formato decimal do leiaute: dígitos com até 2 casas.
                    let formato_ok = {
                        let (inteiro, fracao) = match vbc.split_once('.') {
                            Some((i, f)) => (i, Some(f)),
                            None => (vbc, None),
                        };
                        !inteiro.is_empty()
                            && inteiro.chars().all(|c| c.is_ascii_digit())
                            && fracao.map_or(true, |f| {
                                !f.is_empty()
                                    && f.len() <= 2
                                    && f.chars().all(|c| c.is_ascii_digit())
                            })
                    };
                    match formato_ok {
                        true => {}
                        false => {
                            issues.push(Issue::erro(
                                "E_VBC_INVALIDO",
                                campo_item(n, "vBC"),
                                format!("vBC \"{vbc}\" inválido: a base de cálculo precisa ser um número maior ou igual a zero."),
                                "Corrija o vBC para o valor da base de cálculo do item (ex.: 100.00).",
                                None,
                            ));
                        }
                    }
                }
            }
        }
    }

    ItemResultado {
        n_item: n,
        x_prod: item.x_prod.clone(),
        cst: item.cst.clone(),
        cclass_trib: item.cclass_trib.clone(),
        issues,
    }
}
