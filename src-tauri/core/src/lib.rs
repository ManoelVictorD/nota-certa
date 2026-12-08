//! nota-certa-core — validação offline de XML de NF-e/NFC-e (grupo IBSCBS).
//!
//! Módulos:
//! - `tables`: tabelas oficiais embarcadas (CST + cClassTrib), versionadas.
//! - `parser`: leitura do XML (quick-xml, sem expansão de entidades).
//! - `validator`: regras da NT 2025.002 (grupo IBSCBS, CST, cClassTrib).
//! - `scanner`: varredura de pasta com limites de segurança.
//! - `report`: exportação do relatório em CSV e HTML autossuficiente.
//! - `model`: tipos serializáveis compartilhados com a interface.

pub mod model;
pub mod parser;
pub mod report;
pub mod scanner;
pub mod tables;
pub mod validator;

pub use model::{Issue, NotaResultado, ScanResultado, Severidade, StatusNota};
pub use tables::Tabelas;
