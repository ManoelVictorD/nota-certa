import { describe, expect, it } from "vitest";
import { TABELAS, buscarCClassTrib, buscarCst } from "../src/lib/tabelas";
import { EXEMPLO_COM_ERRO, EXEMPLO_VALIDO } from "../src/lib/exemplo";
import { escaparHtml, formatarEmissao } from "../src/lib/report";

// Elevação ESP-14: fronteiras das tabelas oficiais e do relatório.
describe("tabelas oficiais (fronteiras)", () => {
  it("busca CST existente e inexistente sem inventar", () => {
    const primeiro = TABELAS.cst[0];
    expect(buscarCst(TABELAS, primeiro.codigo)?.codigo).toBe(primeiro.codigo);
    expect(buscarCst(TABELAS, "999")).toBeUndefined();
    expect(buscarCst(TABELAS, "")).toBeUndefined();
  });
  it("busca cClassTrib existente e fora do subconjunto", () => {
    const primeiro = TABELAS.cclass_trib[0];
    expect(buscarCClassTrib(TABELAS, primeiro.codigo)?.codigo).toBe(primeiro.codigo);
    expect(buscarCClassTrib(TABELAS, "000000")).toBeUndefined();
  });
  it("exemplos sintéticos são XML e distintos", () => {
    expect(EXEMPLO_VALIDO).toContain("<");
    expect(EXEMPLO_COM_ERRO).toContain("<");
    expect(EXEMPLO_VALIDO).not.toBe(EXEMPLO_COM_ERRO);
  });
  it("escaparHtml neutraliza markup e aspas", () => {
    expect(escaparHtml('<script a="b">\'x\'</script>')).not.toContain("<script");
    expect(escaparHtml("a & b")).toBe("a &amp; b");
  });
  it("formatarEmissao trata nulo e inválido sem quebrar", () => {
    expect(formatarEmissao(null)).toBe("-");
    expect(formatarEmissao(undefined)).toBe("-");
    expect(formatarEmissao("nao-e-data")).toBe("nao-e-data");
  });
});
