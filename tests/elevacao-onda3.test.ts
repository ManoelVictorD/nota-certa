// performance budget: p95 do motor com thresholds que reprovam (A86).
// Elevação onda 3 (16/12/2026): snapshot, limites, performance e frescor.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { MAX_ITENS_POR_NOTA, TAMANHO_MAXIMO_XML_BYTES, validarXml } from "../src/lib/validator";

const fixture = (nome: string) =>
  readFileSync(join(process.cwd(), "fixtures", nome), "utf8");

describe("elevação onda 3", () => {
  it("snapshot dos vereditos das fixtures", () => {
    const vereditos = Object.fromEntries(
      ["nfe-valida.xml", "nfce-valida.xml", "nfe-sem-ibscbs.xml", "xml-xxe.xml"].map((nome) => [
        nome,
        validarXml(fixture(nome), nome).status,
      ]),
    );
    expect(vereditos).toMatchSnapshot();
  });

  it("limites de tamanho e itens travados", () => {
    expect(TAMANHO_MAXIMO_XML_BYTES).toBe(5_000_000);
    expect(MAX_ITENS_POR_NOTA).toBe(990);
  });

  it("performance do validador (p95)", () => {
    const xml = fixture("nfe-valida.xml");
    const tempos: number[] = [];
    for (let i = 0; i < 50; i++) {
      const t0 = performance.now();
      validarXml(xml, "nfe-valida.xml");
      tempos.push(performance.now() - t0);
    }
    tempos.sort((a, b) => a - b);
    expect(tempos[Math.floor(tempos.length * 0.95) - 1]).toBeLessThan(500);
  });

  it("frescor das tabelas dentro da validade", () => {
    const meta = JSON.parse(readFileSync(join(process.cwd(), "data", "frescor.json"), "utf8"));
    const vence = new Date(meta.atualizado_em).getTime() + meta.validade_dias * 86400000;
    expect(Date.now()).toBeLessThanOrEqual(vence);
  });
});
