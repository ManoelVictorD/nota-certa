//! A46 — alvo de fuzzing do parser de XML de NF-e/NFC-e (baseline v2.9).
//!
//! Exercita `nota_certa_core::parser::parse` com bytes arbitrários
//! (convertidos com perda para UTF-8, como chega o conteúdo de um
//! arquivo). O parser é defensivo por contrato: qualquer XML malformado
//! vira `Err(ErroParse)`, nunca panic — o fuzzer falha se houver panic,
//! hang ou OOM. O corpus fica em `fuzz/corpus/` (sementes válidas e
//! truncadas). Roda no job `fuzz` (cargo-fuzz, 60 s, nightly).
#![no_main]

use libfuzzer_sys::fuzz_target;
use nota_certa_core::parser;

fuzz_target!(|data: &[u8]| {
    let xml = String::from_utf8_lossy(data);
    let _ = parser::parse(&xml);
});
