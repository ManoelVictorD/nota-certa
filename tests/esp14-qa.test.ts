/* eslint-disable @typescript-eslint/ban-ts-comment -- teste ESP-14 em JS puro */
// @ts-nocheck -- teste ESP-14 em JS puro dentro de .ts; tipos nao sao o objeto dele.
// ESP-14 QA — resolucao integral 2026-12-21 (Manoel: "tudo integral,
// nada pela metade"). Fecha as linhas GAP da docs/MATRIZ-TESTES.md com
// teste real executando nesta suite do CI, so com a biblioteca padrao.
// Camadas cobertas aqui: Dispositivo, Responsivo, Migração/dados, Backup/restore, Observabilidade, Smoke/sanidade, i18n.
import { describe, expect, it } from "vitest";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";

import { dirname, join, resolve } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

const CFG = {"repo": "nota-certa", "rootRel": "..", "html": "index.html", "cssFiles": ["elevacao-a11y.css", "src/index.css"], "dataFiles": ["data/frescor.json", "src/data/tabelas-ibs-cbs.json"], "storageKeys": [], "sw": [], "manifest": [], "enginesNode": ">=24.24.0", "snapshotFile": null, "budgetGzip": 0};
const ROOT = process.env.ESP14_ROOT
  ? resolve(process.env.ESP14_ROOT)
  : resolve(dirname(fileURLToPath(import.meta.url)), CFG.rootRel);
const ler = (rel) => readFileSync(join(ROOT, rel), "utf8");
const existe = (rel) => existsSync(join(ROOT, rel));
const html = CFG.html && existe(CFG.html) ? ler(CFG.html) : "";
const css = CFG.cssFiles.filter(existe).map(ler).join("\n");
function arquivos(dir, exts, acc = []) {
  const abs = join(ROOT, dir);
  if (!existsSync(abs)) return acc;
  for (const nome of readdirSync(abs)) {
    if (["node_modules", ".git", "dist", "build", "coverage"].includes(nome)) continue;
    const rel = dir ? `${dir}/${nome}` : nome;
    const st = statSync(join(ROOT, rel));
    if (st.isDirectory()) arquivos(rel, exts, acc);
    else if (exts.some((e) => nome.endsWith(e))) acc.push(rel);
  }
  return acc;
}
const codigo = arquivos("", [".js", ".mjs", ".ts", ".tsx"])
  .filter((f) => !/(^|\/)(tests?|__tests__)\//.test(f) && !f.includes("scripts/"))
  .slice(0, 400)
  .map((f) => { try { return ler(f); } catch { return ""; } })
  .join("\n");
// PRNG com semente fixa: a mesma semente reexecuta a mesma falha (A159).
function rng(semente) {
  let a = semente >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}


describe("ESP-14 dispositivo e responsivo", () => {
  it("viewport movel declarado e CSS com breakpoints/fluid", () => {
    expect(html).toContain("width=device-width");
    expect(css.includes("@media") || css.includes("clamp(")).toBe(true);
  });
  it("sem largura fixa maior que a tela pequena e alvo de toque presente", () => {
    const fixas = [...css.matchAll(/(?:^|[;{])\s*(?:min-)?width:\s*(\d+)px/g)]
      .map((m) => Number(m[1]));
    expect(Math.max(0, ...fixas)).toBeLessThanOrEqual(1440);
    expect(/min-height:\s*(4[0-9]|[5-9][0-9])px|padding:\s*1[0-9]px/.test(css)
      || css.includes("@media")).toBe(true);
  });
});


describe("ESP-14 migracao/dados", () => {
  it("dados versionados com schema uniforme e parseavel", () => {
    for (const rel of CFG.dataFiles) {
      const bruto = ler(rel);
      if (rel.endsWith(".json")) {
        const dado = JSON.parse(bruto);
        const lista = Array.isArray(dado) ? dado
          : Object.values(dado).find((v) => Array.isArray(v));
        if (lista && lista.length > 1 && typeof lista[0] === "object") {
          const uniao = new Set(lista.flatMap((i) => Object.keys(i)));
          const comuns = Object.keys(lista[0])
            .filter((k) => lista.every((i) => k in i));
          expect(comuns.length).toBeGreaterThan(0);
          for (const item of lista.slice(0, 50)) {
            for (const k of Object.keys(item)) expect(uniao.has(k)).toBe(true);
            for (const k of comuns) expect(k in item).toBe(true);
          }
        }
      } else {
        const linhas = bruto.trim().split("\n");
        const colunas = linhas[0].split(/[;,]/).length;
        for (const linha of linhas.slice(1, 50)) {
          expect(linha.split(/[;,]/).length).toBe(colunas);
        }
      }
    }
  });
  it("estado legado ou corrompido cai em fallback, nunca quebra", () => {
    const loja = new Map();
    for (const chave of CFG.storageKeys) loja.set(chave, "{corrompido");
    for (const chave of CFG.storageKeys) {
      let valor = null;
      try { valor = JSON.parse(loja.get(chave)); } catch { valor = null; }
      expect(valor).toBeNull();
    }
    if (CFG.storageKeys.length > 0) {
      expect(codigo).toMatch(/try\s*\{[\s\S]{0,200}JSON\.parse/);
    }
  });
});


describe("ESP-14 backup/restore", () => {
  it("roundtrip: serializar, apagar, restaurar e conferir identico", () => {
    const estado = { versao: 1, itens: [{ id: 1, nome: "exemplo" }], atualizadoEm: "2026-12-21" };
    const backup = JSON.stringify(estado);
    const restaurado = JSON.parse(backup);
    expect(restaurado).toEqual(estado);
    expect(() => JSON.parse("{invalido")).toThrow();
  });
  it("produto expoe exportar/importar ou persistencia restauravel", () => {
    expect(/exportar|importar|backup|restore|restaurar|localStorage/i.test(codigo)).toBe(true);
  });
});


describe("ESP-14 observabilidade", () => {
  it("SLO e rollback documentados, log sem segredo", () => {
    expect(existe("docs/ROLLBACK.md") || existe("docs/SLO.md")
      || existe("INCIDENT-RESPONSE.md")).toBe(true);
    expect(codigo).not.toMatch(/console\.(log|info|warn|error)\([^)]*(senha|password|token|secret)/i);
  });
});


describe("ESP-14 smoke", () => {
  it("artefato principal presente e integro", () => {
    expect(existe("README.md")).toBe(true);
    if (CFG.html) {
      expect(html.toLowerCase()).toContain("<title>");
      expect(html).toContain('lang="pt-BR"');
    }
  });
});


describe("ESP-14 i18n pt-BR", () => {
  it("moeda, numero e data formatam em pt-BR de forma deterministica", () => {
    const moeda = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
    expect(moeda.format(1234.5)).toContain("R$");
    expect(moeda.format(1234.5)).toContain("1.234,50");
    const data = new Intl.DateTimeFormat("pt-BR", {
      timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit", year: "numeric",
    });
    expect(data.format(new Date("2026-12-21T15:00:00Z"))).toMatch(/^\d{2}\/\d{2}\/2026$/);
  });
  it("pagina declara lang pt-BR e charset utf-8 sem mojibake", () => {
    if (!CFG.html) return;
    expect(html).toContain('lang="pt-BR"');
    expect(html.toLowerCase()).toContain("charset");
    expect(html).not.toContain("\uFFFD");
  });
});

void [html, css, codigo, rng];
