//! Comandos Tauri do nota-certa.
//!
//! O front-end nunca lê arquivo nem valida XML sozinho no modo desktop:
//! cada comando valida os argumentos (tamanho, formato, caminho), chama o
//! núcleo (`nota-certa-core`) e devolve só o resultado. Erros chegam como
//! mensagens genéricas em pt-BR — sem stack trace, sem caminho interno (A8).
//! O relatório mostra só o NOME do arquivo, nunca o caminho completo.

use nota_certa_core::model::{NotaResultado, ScanResultado};
use nota_certa_core::{scanner, tables::Tabelas, validator};
use serde::Serialize;
use std::path::Path;

/// Limite de caracteres do caminho de pasta aceito pelo comando.
const MAX_CAMINHO_CHARS: usize = 4096;
/// Limite de caracteres do nome de arquivo aceito pelo comando.
const MAX_NOME_ARQUIVO_CHARS: usize = 255;

#[derive(Serialize)]
struct InfoTabelas {
    versao: String,
    versao_fonte: String,
    fonte: String,
    atualizado_em: String,
    conferido_em: String,
    cst_total: usize,
    cclass_trib_total: usize,
    aviso: String,
}

/// Versão e cobertura das tabelas oficiais embarcadas.
#[tauri::command]
fn info_tabelas() -> InfoTabelas {
    let t = Tabelas::embarcadas();
    InfoTabelas {
        versao: t.versao.clone(),
        versao_fonte: t.versao_fonte.clone(),
        fonte: t.fonte.clone(),
        atualizado_em: t.atualizado_em.clone(),
        conferido_em: t.conferido_em.clone(),
        cst_total: t.cst.len(),
        cclass_trib_total: t.cclass_trib.len(),
        aviso: t.aviso.clone(),
    }
}

/// Valida todos os XMLs de uma pasta (recursivo, com os limites do scanner:
/// 500 arquivos, 5 MB por arquivo, 8 níveis, sem symlink para fora).
#[tauri::command]
fn validar_pasta(caminho: String) -> Result<ScanResultado, String> {
    let caminho = caminho.trim();
    if caminho.is_empty() || caminho.chars().count() > MAX_CAMINHO_CHARS {
        return Err("informe o caminho de uma pasta válida.".to_string());
    }
    scanner::varrer_pasta(Path::new(caminho), Tabelas::embarcadas()).map_err(|e| e.to_string())
}

/// Valida UM XML já lido pelo front-end (arquivos avulsos escolhidos no
/// seletor). `arquivo` é só o nome — qualquer separador de caminho é
/// descartado, porque o nome nunca é usado como caminho no disco.
#[tauri::command]
fn validar_xml_texto(xml: String, arquivo: String) -> Result<NotaResultado, String> {
    let nome = arquivo
        .rsplit(['/', '\\'])
        .next()
        .unwrap_or("arquivo.xml")
        .trim();
    if nome.is_empty() || nome.chars().count() > MAX_NOME_ARQUIVO_CHARS {
        return Err("nome de arquivo inválido.".to_string());
    }
    Ok(validator::validar_xml(&xml, nome, Tabelas::embarcadas()))
}

/// Checagem de atualizacao assinada (ESP-08): o plugin updater confere
/// a assinatura minisign do pacote contra a chave publica embutida no
/// tauri.conf.json antes de instalar; pacote sem assinatura valida e
/// recusado pelo proprio plugin (a verificacao nao pode ser desligada).
/// Sem rede ou sem release nova, falha em silencio e o app segue local.
/// A instalacao so acontece com confirmacao da pessoa na interface
/// (comando `instalar_atualizacao`), nunca automatica em silencio.
#[tauri::command]
async fn verificar_atualizacao(app: tauri::AppHandle) -> Result<Option<String>, String> {
    use tauri_plugin_updater::UpdaterExt;
    let updater = app.updater().map_err(|e| e.to_string())?;
    match updater.check().await {
        Ok(Some(update)) => Ok(Some(update.version)),
        Ok(None) => Ok(None),
        Err(_) => Ok(None),
    }
}

#[tauri::command]
async fn instalar_atualizacao(app: tauri::AppHandle) -> Result<bool, String> {
    use tauri_plugin_updater::UpdaterExt;
    let updater = app.updater().map_err(|e| e.to_string())?;
    let update = updater.check().await.map_err(|e| e.to_string())?;
    match update {
        Some(update) => {
            update
                .download_and_install(|_, _| {}, || {})
                .await
                .map_err(|e| e.to_string())?;
            app.restart();
        }
        None => Ok(false),
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
            use tauri::Manager;
            if let Some(janela) = app.get_webview_window("main") {
                let _ = janela.unminimize();
                let _ = janela.set_focus();
            }
        }))
        .plugin(tauri_plugin_updater::Builder::new().build())
        .plugin(tauri_plugin_process::init())
        .invoke_handler(tauri::generate_handler![
            verificar_atualizacao,
            instalar_atualizacao,
            info_tabelas,
            validar_pasta,
            validar_xml_texto
        ])
        .run(tauri::generate_context!())
        .expect("erro ao iniciar o nota-certa");
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn caminho_vazio_e_longo_sao_recusados_sem_tocar_o_disco() {
        assert!(validar_pasta(String::new()).is_err());
        assert!(validar_pasta(" ".repeat(10)).is_err());
        assert!(validar_pasta("a".repeat(MAX_CAMINHO_CHARS + 1)).is_err());
    }

    #[test]
    fn pasta_inexistente_e_erro_generico_sem_caminho_interno() {
        let err = validar_pasta("/pasta/que/nao/existe".to_string()).unwrap_err();
        assert!(!err.contains("/pasta/que/nao/existe"));
    }

    #[test]
    fn nome_de_arquivo_com_caminho_e_sanitizado() {
        let r = validar_xml_texto(
            "<nfeProc><NFe><infNFe Id=\"NFe1\"><ide><mod>55</mod></ide></infNFe></NFe></nfeProc>"
                .to_string(),
            "../../etc/passwd.xml".to_string(),
        )
        .expect("validar_xml_texto não deve falhar");
        assert_eq!(r.arquivo, "passwd.xml");
    }

    #[test]
    fn xml_com_entidade_e_recusado_no_comando() {
        let r = validar_xml_texto(
            "<?xml version=\"1.0\"?><!DOCTYPE NFe [<!ENTITY xxe SYSTEM \"file:///etc/passwd\">]><nfeProc/>".to_string(),
            "xxe.xml".to_string(),
        )
        .expect("validar_xml_texto não deve falhar");
        assert_eq!(r.status, nota_certa_core::model::StatusNota::Reprovada);
        assert!(r.issues.iter().any(|i| i.codigo == "E_ENTIDADE_XML"));
    }
}
