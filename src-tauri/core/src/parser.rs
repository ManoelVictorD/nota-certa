//! Parser do XML da NF-e/NFC-e (quick-xml, sem expansão de entidades).
//!
//! Extrai só os campos necessários à validação do grupo IBSCBS:
//! identificação (`ide`), emitente (`emit`) e os itens (`det`).
//! Caminho ABSOLUTO esperado (`nfeProc/NFe/infNFe/...` ou
//! `NFe/infNFe/...`): campo em qualquer outra profundidade é ignorado,
//! a PRIMEIRA ocorrência vence e duplicidade vira erro de validação
//! (`duplicados`) — campo fake plantado depois não sobrescreve o real
//! (auditoria 14/12/2026). Entidades externas NÃO são expandidas e
//! arquivos com `<!ENTITY` são recusados antes do parse (validator).

use quick_xml::events::Event;
use quick_xml::reader::Reader;
use quick_xml::XmlVersion;
use std::collections::HashMap;

/// Profundidade máxima de aninhamento aceita (leiaute real: ~8).
const MAX_PROFUNDIDADE: usize = 64;

#[derive(Debug, Clone, Default)]
pub struct ItemParseado {
    pub n_item: u32,
    pub x_prod: Option<String>,
    /// `true` se o grupo `det/imposto/IBSCBS` existe (mesmo que vazio).
    pub tem_ibscbs: bool,
    pub cst: Option<String>,
    pub cclass_trib: Option<String>,
    pub vbc: Option<String>,
}

#[derive(Debug, Clone, Default)]
pub struct NotaParseada {
    /// Chave de acesso (44 dígitos), sem o prefixo `NFe`.
    pub chave: Option<String>,
    pub modelo: Option<String>,
    pub numero: Option<String>,
    pub dh_emi: Option<String>,
    pub fin_nfe: Option<String>,
    pub emitente: Option<String>,
    /// Código de Regime Tributário do emitente (1, 2, 3 ou 4).
    pub crt: Option<String>,
    pub itens: Vec<ItemParseado>,
    /// Campos repetidos no caminho absoluto (ex.: `ide/mod`,
    /// `det[1]/imposto/IBSCBS/CST`) — viram erro no validador.
    pub duplicados: Vec<String>,
}

#[derive(Debug, Clone)]
pub struct ErroParse {
    pub mensagem: String,
}

fn nome_local(nome: &str) -> String {
    match nome.rfind(':') {
        Some(i) => nome[i + 1..].to_string(),
        None => nome.to_string(),
    }
}

/// Prefixo absoluto até `infNFe` (inclusive), se a pilha estiver nele.
fn prefixo_inf_nfe(pilha: &[String]) -> Option<usize> {
    // Devolve o comprimento do prefixo: [NFe, infNFe] ou
    // [nfeProc, NFe, infNFe].
    if pilha.len() >= 2 && pilha[0] == "NFe" && pilha[1] == "infNFe" {
        Some(2)
    } else if pilha.len() >= 3 && pilha[0] == "nfeProc" && pilha[1] == "NFe" && pilha[2] == "infNFe"
    {
        Some(3)
    } else {
        None
    }
}

/// Caminho relativo a infNFe, ex.: ["ide","mod"], se dentro de infNFe.
fn rel_inf_nfe<'a>(pilha: &'a [String]) -> Option<&'a [String]> {
    prefixo_inf_nfe(pilha).map(|n| &pilha[n..])
}

fn eh(rel: &[String], partes: &[&str]) -> bool {
    rel.len() == partes.len() && rel.iter().zip(partes.iter()).all(|(a, b)| a == b)
}

/// Registra ocorrência de campo; duplicidade entra em `duplicados` 1x.
fn contar(contagem: &mut HashMap<String, usize>, duplicados: &mut Vec<String>, campo: &str) {
    let n = contagem.entry(campo.to_string()).or_insert(0);
    *n += 1;
    if *n == 2 && !duplicados.iter().any(|d| d == campo) {
        duplicados.push(campo.to_string());
    }
}

pub fn parse(xml: &str) -> Result<NotaParseada, ErroParse> {
    let mut reader = Reader::from_str(xml);
    reader.config_mut().trim_text(true);

    let mut nota = NotaParseada::default();
    let mut pilha: Vec<String> = Vec::new();
    let mut raiz: Option<String> = None;
    let mut raiz_fechada = false;
    let mut item_atual: Option<ItemParseado> = None;
    let mut contagem_nota: HashMap<String, usize> = HashMap::new();
    let mut contagem_item: HashMap<String, usize> = HashMap::new();

    loop {
        let evento = reader.read_event().map_err(|e| ErroParse {
            mensagem: format!("XML malformado (posição {}): {e}", reader.buffer_position()),
        })?;
        match evento {
            Event::Start(e) => {
                let nome = nome_local(e.name().as_ref());
                if pilha.is_empty() {
                    if raiz_fechada {
                        return Err(ErroParse {
                            mensagem: "XML malformado: mais de um elemento raiz.".to_string(),
                        });
                    }
                    raiz = Some(nome.clone());
                }
                if pilha.len() >= MAX_PROFUNDIDADE {
                    return Err(ErroParse {
                        mensagem: "XML malformado: aninhamento profundo demais.".to_string(),
                    });
                }
                pilha.push(nome);
                registrar_inicio(
                    &pilha,
                    &e,
                    &mut nota,
                    &mut item_atual,
                    &mut contagem_nota,
                    &mut contagem_item,
                );
            }
            Event::Empty(e) => {
                let nome = nome_local(e.name().as_ref());
                if pilha.is_empty() {
                    if raiz_fechada {
                        return Err(ErroParse {
                            mensagem: "XML malformado: mais de um elemento raiz.".to_string(),
                        });
                    }
                    raiz = Some(nome.clone());
                    raiz_fechada = true;
                }
                let mut com_nome = pilha.clone();
                com_nome.push(nome);
                let era_det = rel_inf_nfe(&com_nome)
                    .map(|r| eh(r, &["det"]))
                    .unwrap_or(false);
                registrar_inicio(
                    &com_nome,
                    &e,
                    &mut nota,
                    &mut item_atual,
                    &mut contagem_nota,
                    &mut contagem_item,
                );
                if era_det {
                    if let Some(item) = item_atual.take() {
                        nota.itens.push(item);
                    }
                }
            }
            Event::Text(e) => {
                let texto = e.xml10_content().trim().to_string();
                if texto.is_empty() {
                    continue;
                }
                atribuir_texto(&mut nota, &mut item_atual, &pilha, &texto);
            }
            Event::End(e) => {
                let nome = nome_local(e.name().as_ref());
                match pilha.last() {
                    Some(aberto) if *aberto == nome => {}
                    _ => {
                        return Err(ErroParse {
                            mensagem: format!(
                                "XML malformado: fechamento </{nome}> sem abertura correspondente."
                            ),
                        });
                    }
                }
                if rel_inf_nfe(&pilha)
                    .map(|r| eh(r, &["det"]))
                    .unwrap_or(false)
                {
                    if let Some(item) = item_atual.take() {
                        nota.itens.push(item);
                    }
                }
                pilha.pop();
                if pilha.is_empty() {
                    raiz_fechada = true;
                }
            }
            Event::Eof => {
                if let Some(aberto) = pilha.last() {
                    return Err(ErroParse {
                        mensagem: format!("XML malformado: o elemento <{aberto}> não foi fechado."),
                    });
                }
                break;
            }
            _ => {}
        }
    }

    match raiz.as_deref() {
        Some("NFe") | Some("nfeProc") => Ok(nota),
        Some(outro) => Err(ErroParse {
            mensagem: format!(
                "o elemento raiz é <{outro}>, não <NFe> nem <nfeProc> — este arquivo não é um XML de NF-e/NFC-e."
            ),
        }),
        None => Err(ErroParse {
            mensagem: "o arquivo está vazio ou não contém XML.".to_string(),
        }),
    }
}

/// Trata abertura (ou elemento vazio) já com o nome na pilha.
fn registrar_inicio(
    pilha: &[String],
    e: &quick_xml::events::BytesStart<'_>,
    nota: &mut NotaParseada,
    item_atual: &mut Option<ItemParseado>,
    contagem_nota: &mut HashMap<String, usize>,
    contagem_item: &mut HashMap<String, usize>,
) {
    // infNFe em si: rel vazio dentro do prefixo absoluto.
    if eh(pilha, &["NFe", "infNFe"]) || eh(pilha, &["nfeProc", "NFe", "infNFe"]) {
        contar(contagem_nota, &mut nota.duplicados, "infNFe");
        if nota.chave.is_none() {
            for attr in e.attributes().flatten() {
                if nome_local(attr.key.as_ref()) == "Id" {
                    if let Ok(v) = attr.normalized_value(XmlVersion::Implicit1_0) {
                        nota.chave = Some(v.strip_prefix("NFe").unwrap_or(&v).to_string());
                    }
                }
            }
        }
        return;
    }
    let Some(rel) = rel_inf_nfe(pilha) else {
        return;
    };
    let rel: Vec<String> = rel.to_vec();
    if eh(&rel, &["ide"]) {
        contar(contagem_nota, &mut nota.duplicados, "ide");
    } else if eh(&rel, &["emit"]) {
        contar(contagem_nota, &mut nota.duplicados, "emit");
    } else if eh(&rel, &["det"]) {
        let mut item = ItemParseado::default();
        for attr in e.attributes().flatten() {
            if nome_local(attr.key.as_ref()) == "nItem" {
                if let Ok(v) = attr.normalized_value(XmlVersion::Implicit1_0) {
                    item.n_item = v.parse::<u32>().unwrap_or(0);
                }
            }
        }
        *item_atual = Some(item);
        contagem_item.clear();
    } else if eh(&rel, &["det", "imposto", "IBSCBS"]) {
        if let Some(item) = item_atual.as_mut() {
            let n = item.n_item;
            contar(
                contagem_item,
                &mut nota.duplicados,
                &format!("det[{n}]/imposto/IBSCBS"),
            );
            item.tem_ibscbs = true;
        }
    }
    // Campos folha da nota e do item: contagem p/ duplicidade.
    for (partes, campo) in [
        (vec!["ide", "mod"], "ide/mod"),
        (vec!["ide", "nNF"], "ide/nNF"),
        (vec!["ide", "dhEmi"], "ide/dhEmi"),
        (vec!["ide", "finNFe"], "ide/finNFe"),
        (vec!["emit", "xNome"], "emit/xNome"),
        (vec!["emit", "CRT"], "emit/CRT"),
    ] {
        if eh(&rel, &partes) {
            contar(contagem_nota, &mut nota.duplicados, campo);
        }
    }
    if let Some(item) = item_atual.as_ref() {
        let n = item.n_item;
        for (partes, campo) in [
            (vec!["det", "prod", "xProd"], format!("det[{n}]/prod/xProd")),
            (
                vec!["det", "imposto", "IBSCBS", "CST"],
                format!("det[{n}]/imposto/IBSCBS/CST"),
            ),
            (
                vec!["det", "imposto", "IBSCBS", "cClassTrib"],
                format!("det[{n}]/imposto/IBSCBS/cClassTrib"),
            ),
            (
                vec!["det", "imposto", "IBSCBS", "vBC"],
                format!("det[{n}]/imposto/IBSCBS/vBC"),
            ),
        ] {
            if eh(&rel, &partes) {
                contar(contagem_item, &mut nota.duplicados, &campo);
            }
        }
    }
}

fn atribuir_texto(
    nota: &mut NotaParseada,
    item_atual: &mut Option<ItemParseado>,
    pilha: &[String],
    texto: &str,
) {
    let Some(rel) = rel_inf_nfe(pilha) else {
        return;
    };
    // Primeira ocorrência vence: só atribui se ainda vazio (duplicidade
    // já foi registrada na abertura do elemento repetido).
    let atribuir = |slot: &mut Option<String>| {
        if slot.is_none() {
            *slot = Some(texto.to_string());
        }
    };
    if eh(rel, &["ide", "mod"]) {
        atribuir(&mut nota.modelo);
    } else if eh(rel, &["ide", "nNF"]) {
        atribuir(&mut nota.numero);
    } else if eh(rel, &["ide", "dhEmi"]) {
        atribuir(&mut nota.dh_emi);
    } else if eh(rel, &["ide", "finNFe"]) {
        atribuir(&mut nota.fin_nfe);
    } else if eh(rel, &["emit", "xNome"]) {
        atribuir(&mut nota.emitente);
    } else if eh(rel, &["emit", "CRT"]) {
        atribuir(&mut nota.crt);
    } else if let Some(item) = item_atual.as_mut() {
        if eh(rel, &["det", "prod", "xProd"]) {
            atribuir(&mut item.x_prod);
        } else if eh(rel, &["det", "imposto", "IBSCBS", "CST"]) {
            atribuir(&mut item.cst);
        } else if eh(rel, &["det", "imposto", "IBSCBS", "cClassTrib"]) {
            atribuir(&mut item.cclass_trib);
        } else if eh(rel, &["det", "imposto", "IBSCBS", "vBC"]) {
            atribuir(&mut item.vbc);
        }
    }
}
