//! Modelo de dados do nota-certa: achados, resultados por nota e resumo da varredura.
//!
//! Os códigos de achado (`Issue.codigo`) são estáveis e idênticos aos usados
//! pelo validador TypeScript da interface (`src/lib/validator.ts`), para que
//! os dois lados concordem sobre o mesmo XML.

use serde::{Deserialize, Serialize};

/// Severidade de um achado. Erro reprova a nota; aviso pede conferência.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Severidade {
    Erro,
    Aviso,
}

/// Um problema (ou ponto de atenção) encontrado num campo exato do XML.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct Issue {
    /// Código estável do achado, ex.: `E_CST_FORMATO`.
    /// `String` (não `&'static str`) para que o tipo possa ser
    /// desserializado — o front-end recebe os achados como JSON.
    pub codigo: String,
    pub severidade: Severidade,
    /// Caminho do campo no XML, ex.: `det[2]/imposto/IBSCBS/CST`.
    pub campo: String,
    pub mensagem: String,
    /// O que corrigir, em linguagem direta.
    pub sugestao: String,
    /// Regra da NT 2025.002, quando aplicável (ex.: `UB12-10`).
    #[serde(skip_serializing_if = "Option::is_none")]
    pub regra: Option<String>,
}

impl Issue {
    pub fn erro(
        codigo: impl Into<String>,
        campo: impl Into<String>,
        mensagem: impl Into<String>,
        sugestao: impl Into<String>,
        regra: Option<String>,
    ) -> Self {
        Self {
            codigo: codigo.into(),
            severidade: Severidade::Erro,
            campo: campo.into(),
            mensagem: mensagem.into(),
            sugestao: sugestao.into(),
            regra,
        }
    }

    pub fn aviso(
        codigo: impl Into<String>,
        campo: impl Into<String>,
        mensagem: impl Into<String>,
        sugestao: impl Into<String>,
        regra: Option<String>,
    ) -> Self {
        Self {
            codigo: codigo.into(),
            severidade: Severidade::Aviso,
            campo: campo.into(),
            mensagem: mensagem.into(),
            sugestao: sugestao.into(),
            regra,
        }
    }
}

/// Status final de uma nota após a validação.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum StatusNota {
    /// Nenhum erro e nenhum aviso.
    Aprovada,
    /// Sem erros, mas com avisos a conferir.
    ComAvisos,
    /// Pelo menos um erro — corrigir antes de emitir.
    Reprovada,
}

/// Resultado da validação de um item (`det`) da nota.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct ItemResultado {
    pub n_item: u32,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub x_prod: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub cst: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub cclass_trib: Option<String>,
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub issues: Vec<Issue>,
}

/// Resultado da validação de uma nota (um arquivo XML).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct NotaResultado {
    /// Só o nome do arquivo, nunca o caminho completo (privacidade do relatório).
    pub arquivo: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub chave: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub modelo: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub numero: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub dh_emi: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub emitente: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub crt: Option<String>,
    pub status: StatusNota,
    /// Achados da nota como um todo (XML malformado, modelo, etc.).
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub issues: Vec<Issue>,
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub itens: Vec<ItemResultado>,
}

impl NotaResultado {
    /// Nota que nem chegou a ser analisada (XML malformado, arquivo grande, etc.).
    pub fn falha(arquivo: impl Into<String>, issue: Issue) -> Self {
        Self {
            arquivo: arquivo.into(),
            chave: None,
            modelo: None,
            numero: None,
            dh_emi: None,
            emitente: None,
            crt: None,
            status: StatusNota::Reprovada,
            issues: vec![issue],
            itens: vec![],
        }
    }

    pub fn total_erros(&self) -> usize {
        let de_itens: usize = self
            .itens
            .iter()
            .map(|i| {
                i.issues
                    .iter()
                    .filter(|x| x.severidade == Severidade::Erro)
                    .count()
            })
            .sum();
        de_itens
            + self
                .issues
                .iter()
                .filter(|x| x.severidade == Severidade::Erro)
                .count()
    }

    pub fn total_avisos(&self) -> usize {
        let de_itens: usize = self
            .itens
            .iter()
            .map(|i| {
                i.issues
                    .iter()
                    .filter(|x| x.severidade == Severidade::Aviso)
                    .count()
            })
            .sum();
        de_itens
            + self
                .issues
                .iter()
                .filter(|x| x.severidade == Severidade::Aviso)
                .count()
    }
}

/// Resumo agregado de uma varredura.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct Resumo {
    pub total_arquivos: usize,
    pub aprovadas: usize,
    pub com_avisos: usize,
    pub reprovadas: usize,
    pub total_erros: usize,
    pub total_avisos: usize,
    /// Arquivos ignorados (não-XML) dentro da pasta.
    pub ignorados: usize,
}

/// Resultado completo de uma varredura de pasta.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct ScanResultado {
    pub versao_tabelas: String,
    pub resumo: Resumo,
    pub notas: Vec<NotaResultado>,
}
