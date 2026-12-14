//! Regressões da auditoria quíntupla 14/12/2026 (bloco C) — A69.
use nota_certa_core::model::StatusNota;
use nota_certa_core::{scanner, tables::Tabelas, validator};

#[test]
fn campo_duplicado_primeira_vence_e_reprova() {
    let xml = r#"<nfeProc><NFe><infNFe Id="NFe1"><ide><mod>99</mod><mod>55</mod><nNF>1</nNF></ide><emit><xNome>X</xNome><CRT>3</CRT></emit><det nItem="1"><prod><xProd>A</xProd></prod><imposto><IBSCBS><CST>999</CST><CST>000</CST><cClassTrib>000001</cClassTrib><vBC>1.00</vBC></IBSCBS></imposto></det></infNFe></NFe></nfeProc>"#;
    let r = validator::validar_xml(xml, "dup.xml", Tabelas::embarcadas());
    assert_eq!(r.modelo.as_deref(), Some("99"));
    assert_eq!(r.status, StatusNota::Reprovada);
    assert!(r.issues.iter().any(|i| i.codigo == "E_CAMPO_DUPLICADO"));
    assert_eq!(r.itens[0].cst.as_deref(), Some("999"));
}

#[test]
fn campo_fake_fora_do_caminho_absoluto_e_ignorado() {
    let xml = r#"<nfeProc><NFe><infNFe Id="NFe1"><ide><mod>99</mod></ide><emit><xNome>X</xNome><CRT>3</CRT></emit><det nItem="1"><prod><xProd>A</xProd></prod><imposto><IBSCBS><CST>000</CST><cClassTrib>000001</cClassTrib><vBC>1.00</vBC></IBSCBS></imposto></det><extra><ide><mod>55</mod></ide></extra></infNFe></NFe></nfeProc>"#;
    let r = validator::validar_xml(xml, "fake.xml", Tabelas::embarcadas());
    assert_eq!(r.modelo.as_deref(), Some("99"));
    assert_eq!(r.status, StatusNota::Reprovada);
}

#[cfg(unix)]
#[test]
fn fifo_e_ciclo_de_symlink_nao_travam_varredura() {
    use std::os::unix::fs::symlink;
    let base = std::env::temp_dir().join(format!("nota-certa-1412-{}", std::process::id()));
    let _ = std::fs::remove_dir_all(&base);
    std::fs::create_dir_all(&base).unwrap();
    std::fs::write(base.join("ok.xml"), "<nfeProc/>").unwrap();
    // FIFO .xml: ler travaria; tem que ser ignorado.
    let fifo = base.join("preso.xml");
    let status = std::process::Command::new("mkfifo")
        .arg(&fifo)
        .status()
        .unwrap();
    assert!(status.success());
    // Ciclo: muitos symlinks para a raiz.
    for i in 0..20 {
        symlink(&base, base.join(format!("ciclo-{i}"))).unwrap();
    }
    let r = scanner::varrer_pasta(&base, Tabelas::embarcadas()).unwrap();
    assert_eq!(r.resumo.total_arquivos, 1);
    let _ = std::fs::remove_dir_all(&base);
}
