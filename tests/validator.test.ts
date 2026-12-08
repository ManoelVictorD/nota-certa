// Testes do validador TypeScript contra os mesmos fixtures do núcleo Rust.
// Cada fixture tem o resultado esperado documentado no nome: o teste afirma
// o status e os códigos de achado exatos — não só "passou/falhou". Se um
// teste aqui divergir do equivalente em Rust, é bug de paridade.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { TABELAS } from "../src/lib/tabelas";
import type { NotaResultado } from "../src/lib/types";
import { validarXml } from "../src/lib/validator";

function fixture(nome: string): string {
  // O Vitest roda com o cwd na raiz do projeto.
  return readFileSync(join(process.cwd(), "fixtures", nome), "utf-8");
}

function codigos(resultado: NotaResultado): string[] {
  const lista: string[] = resultado.issues.map((i) => i.codigo);
  for (const item of resultado.itens) {
    lista.push(...item.issues.map((i) => i.codigo));
  }
  return lista.sort();
}

describe("tabelas embarcadas", () => {
  it("CST completo (18) e cClassTrib coerente com o CST", () => {
    expect(TABELAS.versao).toBe("1.0.0");
    expect(TABELAS.cst).toHaveLength(18);
    expect(TABELAS.cst.some((c) => c.codigo === "000")).toBe(true);
    expect(TABELAS.cst.some((c) => c.codigo === "830")).toBe(true);
    expect(TABELAS.cst.find((c) => c.codigo === "220")?.ativo).toBe(false);
    for (const cc of TABELAS.cclass_trib) {
      expect(cc.codigo.slice(0, 3)).toBe(cc.cst);
      expect(TABELAS.cst.some((c) => c.codigo === cc.cst)).toBe(true);
    }
  });
});

describe("fixtures válidos", () => {
  it("nfe-valida.xml é aprovada, com chave, modelo, número e CRT", () => {
    const r = validarXml(fixture("nfe-valida.xml"), "nfe-valida.xml");
    expect(r.status).toBe("Aprovada");
    expect(r.modelo).toBe("55");
    expect(r.numero).toBe("1234");
    expect(r.crt).toBe("3");
    expect(r.itens).toHaveLength(2);
    expect(r.chave).toBe("35260712345678000195590000000012340000012345");
  });

  it("nfce-valida.xml é aprovada (modelo 65)", () => {
    const r = validarXml(fixture("nfce-valida.xml"), "nfce-valida.xml");
    expect(r.status).toBe("Aprovada");
    expect(r.modelo).toBe("65");
  });
});

describe("grupo IBSCBS ausente", () => {
  it("CRT 3 sem grupo é erro E_IBSCBS_AUSENTE (UB12-10)", () => {
    const r = validarXml(fixture("nfe-sem-ibscbs.xml"), "nfe-sem-ibscbs.xml");
    expect(r.status).toBe("Reprovada");
    expect(codigos(r)).toEqual(["E_IBSCBS_AUSENTE"]);
    expect(r.itens[0].issues[0].campo).toBe("det[1]/imposto/IBSCBS");
    expect(r.itens[0].issues[0].regra).toBe("UB12-10");
  });

  it("Simples Nacional sem grupo é só aviso", () => {
    const r = validarXml(
      fixture("nfe-simples-sem-ibscbs.xml"),
      "nfe-simples-sem-ibscbs.xml",
    );
    expect(r.status).toBe("ComAvisos");
    expect(codigos(r)).toEqual(["A_IBSCBS_AUSENTE"]);
  });
});

describe("CST e cClassTrib", () => {
  it("CST fora do formato e desconhecido são erros", () => {
    const r = validarXml(fixture("nfe-cst-invalido.xml"), "nfe-cst-invalido.xml");
    expect(r.status).toBe("Reprovada");
    expect(codigos(r)).toEqual([
      "A_CCLASSTRIB_NAO_TABELADO",
      "E_CST_DESCONHECIDO",
      "E_CST_FORMATO",
    ]);
  });

  it("cClassTrib incoerente com o CST é erro", () => {
    const r = validarXml(
      fixture("nfe-cclass-incoerente.xml"),
      "nfe-cclass-incoerente.xml",
    );
    expect(r.status).toBe("Reprovada");
    expect(codigos(r)).toContain("E_CCLASSTRIB_INCOERENTE");
  });

  it("CST 220 encerrado é aviso, não erro", () => {
    const r = validarXml(fixture("nfe-cst-220.xml"), "nfe-cst-220.xml");
    expect(r.status).toBe("ComAvisos");
    expect(codigos(r)).toContain("A_CST_ENCERRADO");
  });

  it("CST ausente e cClassTrib ausente têm códigos próprios", () => {
    const base = fixture("nfe-valida.xml");
    const semCst = validarXml(base.replace("<CST>000</CST>", ""), "sem-cst.xml");
    expect(codigos(semCst)).toContain("E_CST_AUSENTE");
    const semCc = validarXml(
      base.replace("<cClassTrib>000001</cClassTrib>", ""),
      "sem-cc.xml",
    );
    expect(codigos(semCc)).toContain("E_CCLASSTRIB_AUSENTE");
  });
});

describe("XML hostil ou quebrado", () => {
  it("XML malformado (truncado) é reprovado com E_XML_MALFORMADO", () => {
    const r = validarXml(fixture("xml-malformado.xml"), "xml-malformado.xml");
    expect(r.status).toBe("Reprovada");
    expect(codigos(r)).toEqual(["E_XML_MALFORMADO"]);
  });

  it("XML com <!ENTITY é recusado (XXE)", () => {
    const r = validarXml(fixture("xml-xxe.xml"), "xml-xxe.xml");
    expect(r.status).toBe("Reprovada");
    expect(codigos(r)).toEqual(["E_ENTIDADE_XML"]);
  });

  it("arquivo que não é NF-e é reprovado com E_NAO_NFE", () => {
    const r = validarXml(fixture("nao-nfe.xml"), "nao-nfe.xml");
    expect(r.status).toBe("Reprovada");
    expect(codigos(r)).toEqual(["E_NAO_NFE"]);
  });

  it("arquivo acima de 5 MB é recusado", () => {
    const grande = " ".repeat(5_000_001);
    const r = validarXml(grande, "grande.xml");
    expect(r.status).toBe("Reprovada");
    expect(codigos(r)).toEqual(["E_ARQUIVO_GRANDE"]);
  });
});
