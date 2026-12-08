//! Testes do validador contra os fixtures em `fixtures/`.
//!
//! Cada fixture tem o resultado esperado documentado no nome: o teste
//! afirma o status e os códigos de achado exatos — não só "passou/falhou".

use nota_certa_core::model::{Severidade, StatusNota};
use nota_certa_core::scanner;
use nota_certa_core::tables::Tabelas;
use nota_certa_core::validator;
use std::path::Path;

fn tabelas() -> &'static Tabelas {
    Tabelas::embarcadas()
}

fn fixture(nome: &str) -> String {
    let caminho = Path::new(env!("CARGO_MANIFEST_DIR"))
        .join("../../fixtures")
        .join(nome);
    std::fs::read_to_string(&caminho)
        .unwrap_or_else(|_| panic!("fixture ausente: {}", caminho.display()))
}

fn codigos<'a>(resultado: &'a nota_certa_core::NotaResultado) -> Vec<&'a str> {
    let mut lista: Vec<&'a str> = resultado.issues.iter().map(|i| i.codigo.as_str()).collect();
    for item in &resultado.itens {
        lista.extend(item.issues.iter().map(|i| i.codigo.as_str()));
    }
    lista.sort_unstable();
    lista
}

#[test]
fn tabelas_embarcadas_sao_consistentes() {
    let t = tabelas();
    assert_eq!(t.versao, "1.0.0");
    // A lista de CST está completa: 18 códigos oficiais.
    assert_eq!(t.cst.len(), 18);
    assert!(t.cst.iter().any(|c| c.codigo == "000"));
    assert!(t.cst.iter().any(|c| c.codigo == "830"));
    // CST 220 está marcado como encerrado.
    let c220 = t.buscar_cst("220").expect("CST 220 ausente");
    assert!(!c220.ativo);
    // Todo cClassTrib embarcado tem CST coerente (3 primeiros dígitos).
    for cc in &t.cclass_trib {
        assert_eq!(&cc.codigo[..3], cc.cst, "cClassTrib {}", cc.codigo);
        assert!(
            t.buscar_cst(&cc.cst).is_some(),
            "CST {} do cClassTrib {} não existe na tabela",
            cc.cst,
            cc.codigo
        );
    }
    assert!(!t.cclass_trib.is_empty());
}

#[test]
fn nfe_valida_aprovada() {
    let xml = fixture("nfe-valida.xml");
    let r = validator::validar_xml(&xml, "nfe-valida.xml", tabelas());
    assert_eq!(r.status, StatusNota::Aprovada);
    assert_eq!(r.total_erros(), 0);
    assert_eq!(r.total_avisos(), 0);
    assert_eq!(r.modelo.as_deref(), Some("55"));
    assert_eq!(r.numero.as_deref(), Some("1234"));
    assert_eq!(r.crt.as_deref(), Some("3"));
    assert_eq!(r.itens.len(), 2);
    assert_eq!(
        r.chave.as_deref(),
        Some("35260712345678000195590000000012340000012345")
    );
}

#[test]
fn nfce_valida_aprovada() {
    let xml = fixture("nfce-valida.xml");
    let r = validator::validar_xml(&xml, "nfce-valida.xml", tabelas());
    assert_eq!(r.status, StatusNota::Aprovada);
    assert_eq!(r.modelo.as_deref(), Some("65"));
}

#[test]
fn sem_ibscbs_crt3_reprovada_ub12_10() {
    let xml = fixture("nfe-sem-ibscbs.xml");
    let r = validator::validar_xml(&xml, "nfe-sem-ibscbs.xml", tabelas());
    assert_eq!(r.status, StatusNota::Reprovada);
    assert_eq!(codigos(&r), vec!["E_IBSCBS_AUSENTE"]);
    let issue = &r.itens[0].issues[0];
    assert_eq!(issue.campo, "det[1]/imposto/IBSCBS");
    assert_eq!(issue.regra.as_deref(), Some("UB12-10"));
    assert_eq!(issue.severidade, Severidade::Erro);
}

#[test]
fn simples_sem_ibscbs_e_so_aviso() {
    let xml = fixture("nfe-simples-sem-ibscbs.xml");
    let r = validator::validar_xml(&xml, "nfe-simples-sem-ibscbs.xml", tabelas());
    assert_eq!(r.status, StatusNota::ComAvisos);
    assert_eq!(codigos(&r), vec!["A_IBSCBS_AUSENTE"]);
    assert_eq!(r.itens[0].issues[0].severidade, Severidade::Aviso);
}

#[test]
fn cst_formato_e_desconhecido() {
    let xml = fixture("nfe-cst-invalido.xml");
    let r = validator::validar_xml(&xml, "nfe-cst-invalido.xml", tabelas());
    assert_eq!(r.status, StatusNota::Reprovada);
    // Item 1: CST "00A" fora do formato. Item 2: CST 999 desconhecido +
    // cClassTrib 999001 fora da tabela embarcada (aviso).
    assert_eq!(
        codigos(&r),
        vec![
            "A_CCLASSTRIB_NAO_TABELADO",
            "E_CST_DESCONHECIDO",
            "E_CST_FORMATO"
        ]
    );
    // Item 2: CST 999 desconhecido + cClassTrib 999001 coerente com ele,
    // mas fora da tabela embarcada (aviso, não erro).
    assert!(codigos(&r).contains(&"E_CST_DESCONHECIDO"));
    assert_eq!(r.itens[1].issues.len(), 2);
}

#[test]
fn cclass_incoerente_e_aviso_de_tabela() {
    let xml = fixture("nfe-cclass-incoerente.xml");
    let r = validator::validar_xml(&xml, "nfe-cclass-incoerente.xml", tabelas());
    assert_eq!(r.status, StatusNota::Reprovada);
    assert!(codigos(&r).contains(&"E_CCLASSTRIB_INCOERENTE"));
    // Item 2: CST 410 + cClassTrib 410010 coerente, mas fora do subconjunto
    // embarcado -> só aviso; CST 410 não exige valores, então sem A_VBC_AUSENTE.
    assert_eq!(r.itens[1].issues.len(), 1);
    assert_eq!(r.itens[1].issues[0].codigo, "A_CCLASSTRIB_NAO_TABELADO");
}

#[test]
fn cst_220_encerrado_e_aviso() {
    let xml = fixture("nfe-cst-220.xml");
    let r = validator::validar_xml(&xml, "nfe-cst-220.xml", tabelas());
    assert_eq!(r.status, StatusNota::ComAvisos);
    assert!(codigos(&r).contains(&"A_CST_ENCERRADO"));
}

#[test]
fn xml_malformado_reprovado() {
    let xml = fixture("xml-malformado.xml");
    let r = validator::validar_xml(&xml, "xml-malformado.xml", tabelas());
    assert_eq!(r.status, StatusNota::Reprovada);
    assert_eq!(codigos(&r), vec!["E_XML_MALFORMADO"]);
}

#[test]
fn xml_com_entidade_e_recusado() {
    let xml = fixture("xml-xxe.xml");
    let r = validator::validar_xml(&xml, "xml-xxe.xml", tabelas());
    assert_eq!(r.status, StatusNota::Reprovada);
    assert_eq!(codigos(&r), vec!["E_ENTIDADE_XML"]);
    // O conteúdo da entidade nunca aparece no resultado.
    assert!(!format!("{r:?}").contains("root:"));
}

#[test]
fn arquivo_que_nao_e_nfe() {
    let xml = fixture("nao-nfe.xml");
    let r = validator::validar_xml(&xml, "nao-nfe.xml", tabelas());
    assert_eq!(r.status, StatusNota::Reprovada);
    assert_eq!(codigos(&r), vec!["E_NAO_NFE"]);
}

#[test]
fn arquivo_grande_e_recusado() {
    let grande = " ".repeat(validator::TAMANHO_MAXIMO_XML_BYTES + 1);
    let r = validator::validar_xml(&grande, "grande.xml", tabelas());
    assert_eq!(r.status, StatusNota::Reprovada);
    assert_eq!(codigos(&r), vec!["E_ARQUIVO_GRANDE"]);
}

#[test]
fn vbc_ausente_e_aviso_e_vbc_invalido_e_erro() {
    let base = fixture("nfe-valida.xml");
    // Sem vBC no item 1 (CST 000 exige valores) -> aviso.
    let sem_vbc = base.replace("<vBC>100.00</vBC>", "");
    let r = validator::validar_xml(&sem_vbc, "sem-vbc.xml", tabelas());
    assert_eq!(r.status, StatusNota::ComAvisos);
    assert!(codigos(&r).contains(&"A_VBC_AUSENTE"));
    // vBC negativo -> erro.
    let vbc_ruim = base.replace("<vBC>100.00</vBC>", "<vBC>-5</vBC>");
    let r = validator::validar_xml(&vbc_ruim, "vbc-ruim.xml", tabelas());
    assert_eq!(r.status, StatusNota::Reprovada);
    assert!(codigos(&r).contains(&"E_VBC_INVALIDO"));
}

#[test]
fn cst_ausente_e_cclass_ausente() {
    let base = fixture("nfe-valida.xml");
    let sem_cst = base.replace("<CST>000</CST>", "");
    let r = validator::validar_xml(&sem_cst, "sem-cst.xml", tabelas());
    assert!(codigos(&r).contains(&"E_CST_AUSENTE"));
    let sem_cc = base.replace("<cClassTrib>000001</cClassTrib>", "");
    let r = validator::validar_xml(&sem_cc, "sem-cc.xml", tabelas());
    assert!(codigos(&r).contains(&"E_CCLASSTRIB_AUSENTE"));
}

#[test]
fn varredura_de_pasta_agrega_resumo() {
    let pasta = Path::new(env!("CARGO_MANIFEST_DIR")).join("../../fixtures");
    let scan = scanner::varrer_pasta(&pasta, tabelas()).expect("varredura falhou");
    // 10 XMLs nos fixtures (o .txt é ignorado).
    assert_eq!(scan.resumo.total_arquivos, 10);
    assert_eq!(scan.resumo.ignorados, 1);
    assert_eq!(scan.resumo.aprovadas, 2); // nfe-valida + nfce-valida
    assert_eq!(scan.resumo.com_avisos, 2); // simples + cst-220
    assert_eq!(scan.resumo.reprovadas, 6);
    assert_eq!(scan.versao_tabelas, "1.0.0");
    // O relatório nunca expõe caminho completo.
    let csv = nota_certa_core::report::para_csv(&scan);
    assert!(!csv.contains("fixtures"));
    let html = nota_certa_core::report::para_html(&scan, "1.0.0");
    assert!(!html.contains("fixtures"));
    assert!(html.contains("nfe-valida.xml"));
    assert!(html.contains("confirme com o seu contador"));
}

#[test]
fn pasta_inexistente_e_erro_tratado() {
    let err = scanner::varrer_pasta(Path::new("/pasta/que/nao/existe"), tabelas());
    assert!(err.is_err());
}

#[test]
fn csv_neutraliza_formula_do_emitente() {
    // Emitente hostil: o CSV nunca pode virar fórmula de planilha.
    let base = fixture("nfe-valida.xml").replace("Empresa Exemplo LTDA", "=2+5+cmd|' /C calc'!A0");
    let r = validator::validar_xml(&base, "hostil.xml", tabelas());
    let scan = nota_certa_core::ScanResultado {
        versao_tabelas: "1.0.0".to_string(),
        resumo: nota_certa_core::model::Resumo {
            total_arquivos: 1,
            aprovadas: 1,
            com_avisos: 0,
            reprovadas: 0,
            total_erros: 0,
            total_avisos: 0,
            ignorados: 0,
        },
        notas: vec![r],
    };
    let csv = nota_certa_core::report::para_csv(&scan);
    assert!(!csv.contains("\"=2+5"), "CSV com fórmula não neutralizada");
    assert!(csv.contains("'=2+5"), "o campo hostil deve sair prefixado");
}
