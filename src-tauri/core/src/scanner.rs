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
use std::collections::HashSet;
use std::fs;
use std::io::Read;
use std::path::{Path, PathBuf};

/// Limite de arquivos XML por varredura.
pub const MAX_ARQUIVOS: usize = 500;
/// Profundidade máxima de subpastas.
pub const MAX_PROFUNDIDADE: usize = 8;
/// Teto total de entradas visitadas (arquivos+pastas+links): ciclo de
/// symlink ou pasta gigante não multiplica a pilha sem limite (14/12).
pub const MAX_ENTRADAS: usize = 20_000;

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
/// Só arquivo REGULAR entra (FIFO/dispositivo/socket são ignorados —
/// ler FIFO travaria a varredura, 14/12); diretório canônico já
/// visitado não é revisitado (ciclo de symlink); teto total de entradas.
fn coletar_xmls(raiz: &Path, raiz_canonica: &Path) -> Result<(Vec<PathBuf>, usize), ErroVarredura> {
    let mut arquivos: Vec<PathBuf> = Vec::new();
    let mut ignorados = 0usize;
    let mut visitadas = 0usize;
    let mut dirs_visitados: HashSet<PathBuf> = HashSet::new();
    dirs_visitados.insert(raiz_canonica.to_path_buf());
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
                ignorados += 1;
                continue;
            }
        };
        for entrada in entradas.flatten() {
            visitadas += 1;
            if visitadas > MAX_ENTRADAS {
                return Err(ErroVarredura::Leitura(format!(
                    "a pasta tem entradas demais (acima de {MAX_ENTRADAS}) — divida em lotes menores."
                )));
            }
            let caminho = entrada.path();
            let tipo = match entrada.file_type() {
                Ok(t) => t,
                Err(_) => continue,
            };
            // Destino real (segue symlink uma vez, via canonicalize) e
            // tipo do DESTINO: FIFO/dispositivo nunca entra.
            let destino = match fs::canonicalize(&caminho) {
                Ok(d) if d.starts_with(raiz_canonica) => d,
                _ => {
                    ignorados += 1;
                    continue;
                }
            };
            let meta = match fs::metadata(&destino) {
                Ok(m) => m,
                Err(_) => continue,
            };
            if meta.is_dir() {
                if dirs_visitados.insert(destino.clone()) {
                    pilha.push((destino, profundidade + 1));
                } else {
                    ignorados += 1; // ciclo/atalho para pasta já varrida
                }
                continue;
            }
            if !meta.is_file() {
                ignorados += 1; // FIFO, dispositivo, socket: nunca ler
                continue;
            }
            let _ = tipo;
            let eh_xml = caminho
                .extension()
                .map(|e| e.eq_ignore_ascii_case("xml"))
                .unwrap_or(false);
            if !eh_xml {
                ignorados += 1;
                continue;
            }
            arquivos.push(destino);
            if arquivos.len() > MAX_ARQUIVOS {
                return Err(ErroVarredura::Leitura(format!(
                    "a pasta tem mais de {MAX_ARQUIVOS} arquivos XML — divida em lotes menores."
                )));
            }
        }
    }

    arquivos.sort();
    arquivos.dedup();
    Ok((arquivos, ignorados))
}

/// Lê um arquivo regular com teto, sem bloquear em arquivo especial:
/// abre com O_NONBLOCK no Unix e confere is_file no descritor aberto
/// (troca entre coleta e leitura não trava nem lê FIFO — 14/12).
fn ler_limitado(caminho: &Path, teto: usize) -> std::io::Result<Vec<u8>> {
    let mut opcoes = fs::OpenOptions::new();
    opcoes.read(true);
    #[cfg(unix)]
    {
        use std::os::unix::fs::OpenOptionsExt;
        #[cfg(target_os = "macos")]
        const O_NONBLOCK: i32 = 0x0004;
        #[cfg(not(target_os = "macos"))]
        const O_NONBLOCK: i32 = 0o4000;
        opcoes.custom_flags(O_NONBLOCK);
    }
    let arquivo = opcoes.open(caminho)?;
    let meta = arquivo.metadata()?;
    if !meta.is_file() {
        return Err(std::io::Error::new(
            std::io::ErrorKind::InvalidData,
            "não é arquivo regular",
        ));
    }
    let mut bytes = Vec::new();
    arquivo.take(teto as u64 + 1).read_to_end(&mut bytes)?;
    Ok(bytes)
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
            match ler_limitado(caminho, TAMANHO_MAXIMO_XML_BYTES) {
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
