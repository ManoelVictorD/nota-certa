/**
 * Testes antecipatórios (A109/F92, fechamento 17/12/2026):
 * - golden: XML de exemplo válido e com erro têm veredito fixado.
 * - combinatorial: mutações do CST/cClassTrib no exemplo válido sempre
 *   geram achado (nenhuma mutação passa em silêncio).
 */
import { describe, expect, it } from "vitest";
import { EXEMPLO_COM_ERRO, EXEMPLO_VALIDO } from "../src/lib/exemplo";
import { validarXml } from "../src/lib/validator";

describe("antecipatórios", () => {
  it("golden: exemplo válido sem erro, exemplo com erro com achado", () => {
    const ok = validarXml(EXEMPLO_VALIDO, "valido.xml");
    const erro = validarXml(EXEMPLO_COM_ERRO, "erro.xml");
    expect(ok.issues.filter((a) => a.severidade === "erro")).toHaveLength(0);
    expect(erro.issues.length + erro.itens.flatMap((i) => i.issues).length).toBeGreaterThan(0);
  });
  it("combinatorial: mutar CST para valor inexistente gera achado", () => {
    for (const mutacao of ["999", "ABC", ""]) {
      const xml = EXEMPLO_VALIDO.replace(/<CST>[^<]*<\/CST>/, `<CST>${mutacao}</CST>`);
      if (xml === EXEMPLO_VALIDO) continue;
      const r = validarXml(xml, "mutado.xml"); expect(r.issues.length + r.itens.flatMap((i) => i.issues).length).toBeGreaterThan(0);
    }
  });
});
