//! Varredura de pasta: encontra os XMLs, valida cada um e agrega o resumo.
//!
//! Limites de segurança (D2 / A20):
//! - no máximo 500 arquivos XML por varredura;
//! - no máximo 5 MB por arquivo (ver `validator::TAMANHO_MAXIMO_XML_BYTES`);
//! - profundidade máxima de 8 níveis de subpasta;
//! - links simbólicos que escapem da pasta escolhida são ignorados;
//! - a varredura é só leitura: nenhum arquivo é modificado.
//!
//! O relatório mostra só o NOME do arquivo, nunca o caminho completo.

use crate::model::{NotaResultado, Resumo, ScanResultado};
use crate::tables::Tabelas;
use crate::validator::{self, TAMANHO_MAXIMO_XML_BYTES};
use std::fs;
use std::path::{Path, PathBuf};

/// Limite de arquivos XML por varredura.
pub const MAX_ARQUIVOS: usize = 500;
/// Profundidade máxima de subpastas.
pub const MAX_PROFUNDIDADE: usize = 8;

#[derive(Debug)]
pub enum ErroVarredura {
    PastaInvalida(String),
    Leitura(String),
}

impl std::fmt::Display for ErroVarredura {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self {
            ErroVarredura::PastaInvalida(m) | ErroVarredura::Leitura(m) => write!(f, "{m}"),
        }
    }
}

impl std::error::Error for ErroVarredura {}

/// Coleta os XMLs de uma pasta (recursivo), respeitando os limites.
fn coletar_xmls(raiz: &Path, raiz_canonica: &Path) -> Result<(Vec<PathBuf>, usize), ErroVarredura> {
    let mut arquivos: Vec<PathBuf> = Vec::new();
    let mut ignorados = 0usize;
    // Pilha de (pasta, profundidade).
    let mut pilha: Vec<(PathBuf, usize)> = vec![(raiz.to_path_buf(), 0)];

    while let Some((pasta, profundidade)) = pilha.pop() {
        if profundidade > MAX_PROFUNDIDADE {
            continue;
        }
        let entradas = match fs::read_dir(&pasta) {
            Ok(e) => e,
            Err(_) if profundidade == 0 => {
                return Err(ErroVarredura::Leitura(
                    "não foi possível ler o conteúdo da pasta escolhida. Confira as permissões."
                        .to_string(),
                ));
            }
            Err(_) => {
                // Subpasta ilegível não aborta a varredura inteira.
                ignorados += 1;
                continue;
            }
        };
        for entrada in entradas.flatten() {
            let caminho = entrada.path();
            let tipo = match entrada.file_type() {
                Ok(t) => t,
                Err(_) => continue,
            };
            // Link simbólico: só segue se o destino canônico ficar dentro da raiz.
            if tipo.is_symlink() {
                match fs::canonicalize(&caminho) {
                    Ok(destino) if destino.starts_with(raiz_canonica) => {}
                    _ => continue,
                }
            }
            if tipo.is_dir() || (tipo.is_symlink() && caminho.is_dir()) {
                pilha.push((caminho, profundidade + 1));
                continue;
            }
            let eh_xml = caminho
                .extension()
                .map(|e| e.eq_ignore_ascii_case("xml"))
                .unwrap_or(false);
            if !eh_xml {
                ignorados += 1;
                continue;
            }
            arquivos.push(caminho);
            if arquivos.len() > MAX_ARQUIVOS {
                return Err(ErroVarredura::Leitura(format!(
                    "a pasta tem mais de {MAX_ARQUIVOS} arquivos XML — divida em lotes menores."
                )));
            }
        }
    }

    arquivos.sort();
    Ok((arquivos, ignorados))
}

/// Varre uma pasta e valida todos os XMLs encontrados.
pub fn varrer_pasta(pasta: &Path, tabelas: &Tabelas) -> Result<ScanResultado, ErroVarredura> {
    let raiz_canonica = fs::canonicalize(pasta).map_err(|_| {
        ErroVarredura::PastaInvalida(
            "a pasta escolhida não existe ou não pode ser lida.".to_string(),
        )
    })?;
    if !raiz_canonica.is_dir() {
        return Err(ErroVarredura::PastaInvalida(
            "o caminho escolhido não é uma pasta.".to_string(),
        ));
    }

    let (arquivos, ignorados) = coletar_xmls(&raiz_canonica, &raiz_canonica)?;

    let mut notas: Vec<NotaResultado> = Vec::new();
    for caminho in &arquivos {
        let nome = caminho
            .file_name()
            .map(|n| n.to_string_lossy().into_owned())
            .unwrap_or_else(|| "arquivo.xml".to_string());
        // Tamanho conferido ANTES de ler (A20): arquivo gigante não vai
        // para a memória para depois ser recusado.
        let tamanho = fs::metadata(caminho).map(|m| m.len()).unwrap_or(0);
        let nota = if tamanho > TAMANHO_MAXIMO_XML_BYTES as u64 {
            NotaResultado::falha(
                &nome,
                crate::model::Issue::erro(
                    "E_ARQUIVO_GRANDE",
                    nome.clone(),
                    format!(
                        "o arquivo tem {tamanho} bytes, acima do limite de {TAMANHO_MAXIMO_XML_BYTES} bytes por XML."
                    ),
                    "Divida a pasta em lotes menores ou confira se o arquivo é mesmo um XML de NF-e.",
                    None,
                ),
            )
        } else {
            match fs::read(caminho) {
                Ok(bytes) => {
                    if bytes.len() > TAMANHO_MAXIMO_XML_BYTES {
                        NotaResultado::falha(
                            &nome,
                            crate::model::Issue::erro(
                                "E_ARQUIVO_GRANDE",
                                nome.clone(),
                                format!(
                                    "o arquivo tem {} bytes, acima do limite de {} bytes por XML.",
                                    bytes.len(),
                                    TAMANHO_MAXIMO_XML_BYTES
                                ),
                                "Divida a pasta em lotes menores ou confira se o arquivo é mesmo um XML de NF-e.",
                                None,
                            ),
                        )
                    } else {
                        match String::from_utf8(bytes) {
                            Ok(xml) => validator::validar_xml(&xml, &nome, tabelas),
                            Err(_) => NotaResultado::falha(
                                &nome,
                                crate::model::Issue::erro(
                                    "E_XML_MALFORMADO",
                                    nome.clone(),
                                    "o arquivo não está em UTF-8 válido.",
                                    "Gere o XML novamente no emissor.",
                                    None,
                                ),
                            ),
                        }
                    }
                }
                Err(_) => NotaResultado::falha(
                    &nome,
                    crate::model::Issue::erro(
                        "E_XML_MALFORMADO",
                        nome.clone(),
                        "não foi possível ler o arquivo.",
                        "Confira as permissões do arquivo e tente novamente.",
                        None,
                    ),
                ),
            }
        };
        notas.push(nota);
    }

    let resumo = Resumo {
        total_arquivos: notas.len(),
        aprovadas: notas
            .iter()
            .filter(|n| n.status == crate::model::StatusNota::Aprovada)
            .count(),
        com_avisos: notas
            .iter()
            .filter(|n| n.status == crate::model::StatusNota::ComAvisos)
            .count(),
        reprovadas: notas
            .iter()
            .filter(|n| n.status == crate::model::StatusNota::Reprovada)
            .count(),
        total_erros: notas.iter().map(|n| n.total_erros()).sum(),
        total_avisos: notas.iter().map(|n| n.total_avisos()).sum(),
        ignorados,
    };

    Ok(ScanResultado {
        versao_tabelas: tabelas.versao.clone(),
        resumo,
        notas,
    })
}
