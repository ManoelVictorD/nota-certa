// Regressão auditoria especializada 17/12/2026: emissão exibida crua em ISO
// (2026-12-07T10:00:00-03:00) na tela e no relatório HTML.
import { describe, expect, it } from "vitest";
import { formatarEmissao } from "../src/lib/report";

describe("auditoria especializada 17/12 — emissão pt-BR", () => {
  it("formata dhEmi ISO como data/hora pt-BR", () => {
    expect(formatarEmissao("2026-12-07T10:00:00-03:00")).toContain("07/12/2026");
    expect(formatarEmissao(null)).toBe("—");
    expect(formatarEmissao("texto-livre")).toBe("texto-livre");
  });
});
