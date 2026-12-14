import { describe, expect, it } from "vitest";
import { validarXml } from "../src/lib/validator";

// Regressões 14/12/2026 (bloco C) — espelho TS do Rust, A69.
describe("auditoria 14/12 — caminho absoluto e duplicidade", () => {
  it("mod/CST duplicados: primeira vence e E_CAMPO_DUPLICADO reprova", () => {
    const r = validarXml(`<nfeProc><NFe><infNFe Id="NFe1"><ide><mod>99</mod><mod>55</mod><nNF>1</nNF></ide><emit><xNome>X</xNome><CRT>3</CRT></emit><det nItem="1"><prod><xProd>A</xProd></prod><imposto><IBSCBS><CST>999</CST><CST>000</CST><cClassTrib>000001</cClassTrib><vBC>1.00</vBC></IBSCBS></imposto></det></infNFe></NFe></nfeProc>`, "dup.xml");
    expect(r.modelo).toBe("99");
    expect(r.status).toBe("Reprovada");
    expect(r.issues.map((i) => i.codigo)).toContain("E_CAMPO_DUPLICADO");
    expect(r.itens[0]?.cst).toBe("999");
  });
  it("ide/mod fake fora do caminho absoluto é ignorado", () => {
    const r = validarXml(`<nfeProc><NFe><infNFe Id="NFe1"><ide><mod>99</mod></ide><emit><xNome>X</xNome><CRT>3</CRT></emit><det nItem="1"><prod><xProd>A</xProd></prod><imposto><IBSCBS><CST>000</CST><cClassTrib>000001</cClassTrib><vBC>1.00</vBC></IBSCBS></imposto></det><extra><ide><mod>55</mod></ide></extra></infNFe></NFe></nfeProc>`, "fake.xml");
    expect(r.modelo).toBe("99");
    expect(r.status).toBe("Reprovada");
  });
});
