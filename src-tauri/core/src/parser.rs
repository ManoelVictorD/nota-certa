//! Parser do XML da NF-e/NFC-e (quick-xml, sem expansão de entidades).
//!
//! Extrai só os campos necessários à validação do grupo IBSCBS:
//! identificação (`ide`), emitente (`emit`) e os itens (`det`).
//! O parser é defensivo: qualquer XML malformado vira erro tratado, nunca
//! panic; entidades externas NÃO são expandidas (quick-xml não as resolve)
//! e arquivos com `<!ENTITY` são recusados antes mesmo do parse (ver
//! `validator::validar_xml`).

use quick_xml::events::Event;
use quick_xml::reader::Reader;
use quick_xml::XmlVersion;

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
}

#[derive(Debug, Clone)]
pub struct ErroParse {
    pub mensagem: String,
}

fn nome_local(nome: &str) -> String {
    // Remove prefixo de namespace (`nfe:infNFe` -> `infNFe`).
    match nome.rfind(':') {
        Some(i) => nome[i + 1..].to_string(),
        None => nome.to_string(),
    }
}

/// Sufixo do caminho atual, ex.: `["ide", "mod"]`.
fn termina_com(pilha: &[String], partes: &[&str]) -> bool {
    if pilha.len() < partes.len() {
        return false;
    }
    pilha[pilha.len() - partes.len()..]
        .iter()
        .zip(partes.iter())
        .all(|(a, b)| a == b)
}

pub fn parse(xml: &str) -> Result<NotaParseada, ErroParse> {
    let mut reader = Reader::from_str(xml);
    reader.config_mut().trim_text(true);

    let mut nota = NotaParseada::default();
    let mut pilha: Vec<String> = Vec::new();
    let mut raiz: Option<String> = None;
    let mut item_atual: Option<ItemParseado> = None;
    let mut texto_pendente = String::new();

    loop {
        let evento = reader.read_event().map_err(|e| ErroParse {
            mensagem: format!("XML malformado (posição {}): {e}", posicao(&reader)),
        })?;
        match evento {
            Event::Start(e) => {
                let nome = nome_local(e.name().as_ref());
                if raiz.is_none() {
                    raiz = Some(nome.clone());
                }
                if nome == "det" && item_atual.is_none() {
                    let mut item = ItemParseado::default();
                    for attr in e.attributes().flatten() {
                        if nome_local(attr.key.as_ref()) == "nItem" {
                            if let Ok(v) = attr.normalized_value(XmlVersion::Implicit1_0) {
                                item.n_item = v.parse::<u32>().unwrap_or(0);
                            }
                        }
                    }
                    item_atual = Some(item);
                }
                if nome == "infNFe" {
                    for attr in e.attributes().flatten() {
                        if nome_local(attr.key.as_ref()) == "Id" {
                            if let Ok(v) = attr.normalized_value(XmlVersion::Implicit1_0) {
                                let chave = v.strip_prefix("NFe").unwrap_or(&v).to_string();
                                nota.chave = Some(chave);
                            }
                        }
                    }
                }
                if nome == "IBSCBS" && termina_com(&pilha, &["det", "imposto"]) {
                    if let Some(item) = item_atual.as_mut() {
                        item.tem_ibscbs = true;
                    }
                }
                pilha.push(nome);
                texto_pendente.clear();
            }
            Event::Empty(e) => {
                let nome = nome_local(e.name().as_ref());
                if raiz.is_none() {
                    raiz = Some(nome.clone());
                }
                if nome == "IBSCBS" && termina_com(&pilha, &["det", "imposto"]) {
                    if let Some(item) = item_atual.as_mut() {
                        item.tem_ibscbs = true;
                    }
                }
                if nome == "det" && item_atual.is_none() {
                    // <det/> vazio conta como item (igual ao espelho TS).
                    let mut item = ItemParseado::default();
                    for attr in e.attributes().flatten() {
                        if nome_local(attr.key.as_ref()) == "nItem" {
                            if let Ok(v) = attr.normalized_value(XmlVersion::Implicit1_0) {
                                item.n_item = v.parse::<u32>().unwrap_or(0);
                            }
                        }
                    }
                    nota.itens.push(item);
                }
                // Elemento vazio não tem texto: nada a coletar.
            }
            Event::Text(e) => {
                // quick-xml 0.42: o texto já vem decodificado (entidades
                // pré-definidas resolvidas); entidades personalizadas não
                // existem aqui porque o validador recusa `<!ENTITY` antes.
                let texto = e.xml10_content().trim().to_string();
                if texto.is_empty() {
                    continue;
                }
                texto_pendente = texto;
                atribuir_texto(&mut nota, &mut item_atual, &pilha, &texto_pendente);
            }
            Event::End(e) => {
                let nome = nome_local(e.name().as_ref());
                if nome == "det" {
                    if let Some(item) = item_atual.take() {
                        nota.itens.push(item);
                    }
                }
                pilha.pop();
                texto_pendente.clear();
            }
            Event::Eof => {
                // quick-xml 0.42 devolve Eof sem erro mesmo com elementos
                // abertos: um XML truncado (tags sem fechamento) tem que ser
                // recusado aqui, senão ele passaria como nota parcial.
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

fn posicao(reader: &Reader<&[u8]>) -> u64 {
    reader.buffer_position()
}

fn atribuir_texto(
    nota: &mut NotaParseada,
    item_atual: &mut Option<ItemParseado>,
    pilha: &[String],
    texto: &str,
) {
    if termina_com(pilha, &["ide", "mod"]) {
        nota.modelo = Some(texto.to_string());
    } else if termina_com(pilha, &["ide", "nNF"]) {
        nota.numero = Some(texto.to_string());
    } else if termina_com(pilha, &["ide", "dhEmi"]) {
        nota.dh_emi = Some(texto.to_string());
    } else if termina_com(pilha, &["ide", "finNFe"]) {
        nota.fin_nfe = Some(texto.to_string());
    } else if termina_com(pilha, &["emit", "xNome"]) {
        nota.emitente = Some(texto.to_string());
    } else if termina_com(pilha, &["emit", "CRT"]) {
        nota.crt = Some(texto.to_string());
    } else if let Some(item) = item_atual.as_mut() {
        if termina_com(pilha, &["prod", "xProd"]) {
            item.x_prod = Some(texto.to_string());
        } else if termina_com(pilha, &["IBSCBS", "CST"]) {
            item.cst = Some(texto.to_string());
        } else if termina_com(pilha, &["IBSCBS", "cClassTrib"]) {
            item.cclass_trib = Some(texto.to_string());
        } else if termina_com(pilha, &["IBSCBS", "vBC"]) {
            item.vbc = Some(texto.to_string());
        }
    }
}
