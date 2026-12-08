//! Tabelas oficiais embarcadas (arquivo de dados versionado).
//!
//! Fonte: Informe Técnico 2025.002 (Portal Nacional da NF-e / Portal da
//! Conformidade Fácil — SVRS). O arquivo é o MESMO usado pela interface
//! (`src/data/tabelas-ibs-cbs.json`): uma única fonte de verdade, lida em
//! tempo de compilação pelo Rust e importada pelo TypeScript.
//!
//! Regra de honestidade: a lista de CST está completa (18 códigos). A lista
//! de cClassTrib embarcada é um SUBCONJUNTO VERIFICADO (31 códigos dos 173
//! oficiais). Um cClassTrib fora da lista embarcada gera AVISO, nunca erro —
//! a tabela oficial muda e o validador não pode reprovar o que não conhece.

use serde::Deserialize;

const TABELAS_JSON: &str = include_str!("../../../src/data/tabelas-ibs-cbs.json");

#[derive(Debug, Clone, Deserialize)]
pub struct Cst {
    pub codigo: String,
    pub nome: String,
    pub descricao: String,
    /// `false` = CST encerrado (ex.: 220, sem cClassTrib ativo desde 01/01/2026).
    #[serde(default = "default_ativo")]
    pub ativo: bool,
    /// `true` quando o CST carrega grupo de valores (vBC, alíquotas).
    /// CSTs de desoneração (400/410) e de ajuste não carregam valores.
    #[serde(default)]
    pub exige_valores: bool,
}

fn default_ativo() -> bool {
    true
}

#[derive(Debug, Clone, Deserialize)]
pub struct CClassTrib {
    pub codigo: String,
    pub cst: String,
    pub descricao: String,
}

#[derive(Debug, Clone, Deserialize)]
pub struct Tabelas {
    pub versao: String,
    pub versao_fonte: String,
    pub fonte: String,
    pub atualizado_em: String,
    pub conferido_em: String,
    pub resumo_fonte: String,
    pub aviso: String,
    pub cst: Vec<Cst>,
    pub cclass_trib: Vec<CClassTrib>,
}

impl Tabelas {
    /// Carrega as tabelas embarcadas. Falha em tempo de teste se o JSON
    /// estiver inválido — nunca em produção, porque o arquivo é validado
    /// pelo CI (`scripts/update-tabelas.mjs` + testes).
    pub fn embarcadas() -> &'static Tabelas {
        use std::sync::OnceLock;
        static TABELAS: OnceLock<Tabelas> = OnceLock::new();
        TABELAS.get_or_init(|| {
            serde_json::from_str(TABELAS_JSON).expect("tabelas-ibs-cbs.json inválido")
        })
    }

    pub fn buscar_cst(&self, codigo: &str) -> Option<&Cst> {
        self.cst.iter().find(|c| c.codigo == codigo)
    }

    pub fn buscar_cclass_trib(&self, codigo: &str) -> Option<&CClassTrib> {
        self.cclass_trib.iter().find(|c| c.codigo == codigo)
    }
}
