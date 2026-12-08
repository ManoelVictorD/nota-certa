// Testes de propriedade (fast-check) do validador TypeScript.
// Invariantes de falha fechada: nenhuma entrada aleatória pode fazer o
// validador lançar exceção, aprovar um documento inválido, ou contradizer
// a si mesmo entre duas execuções.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { buscarCst, TABELAS } from "../src/lib/tabelas";
import { validarXml } from "../src/lib/validator";

const NFE_VALIDA: string = readFileSync(
  join(process.cwd(), "fixtures", "nfe-valida.xml"),
  "utf-8",
);

function codigos(r: ReturnType<typeof validarXml>): string[] {
  const lista: string[] = r.issues.map((i) => i.codigo);
  for (const item of r.itens) lista.push(...item.issues.map((i) => i.codigo));
  return lista;
}

describe("propriedades do validador", () => {
  it("nunca lança exceção e é determinístico para qualquer string", () => {
    fc.assert(
      fc.property(fc.string({ maxLength: 2000 }), (texto) => {
        let a;
        let b;
        expect(() => {
          a = validarXml(texto, "aleatorio.xml");
        }).not.toThrow();
        expect(() => {
          b = validarXml(texto, "aleatorio.xml");
        }).not.toThrow();
        expect(a).toEqual(b);
        expect(["Aprovada", "ComAvisos", "Reprovada"]).toContain(a!.status);
      }),
      { numRuns: 200 },
    );
  });

  it("qualquer string sem raiz NFe/nfeProc é reprovada (falha fechada)", () => {
    fc.assert(
      fc.property(
        fc.string({ maxLength: 500 }).filter((s) => !s.includes("<NFe") && !s.includes("<nfeProc")),
        (texto) => {
          const r = validarXml(texto, "nao-nfe.xml");
          expect(r.status).toBe("Reprovada");
        },
      ),
      { numRuns: 200 },
    );
  });

  it("qualquer XML com <!ENTITY é recusado com E_ENTIDADE_XML", () => {
    fc.assert(
      fc.property(
        fc.string({ maxLength: 300 }).map((s) => `<?xml version="1.0"?><!DOCTYPE NFe [<!ENTITY ${s} "x">]>${NFE_VALIDA}`),
        (xml) => {
          const r = validarXml(xml, "entidade.xml");
          expect(r.status).toBe("Reprovada");
          expect(r.issues[0].codigo).toBe("E_ENTIDADE_XML");
          expect(JSON.stringify(r)).not.toContain("root:");
        },
      ),
      { numRuns: 50 },
    );
  });

  it("CST aleatório: fora da tabela → E_CST_DESCONHECIDO; na tabela → sem esse erro", () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 999 }).map((n) => String(n).padStart(3, "0")), (cst) => {
        const xml = NFE_VALIDA.replace(/<CST>\d{3}<\/CST>/, `<CST>${cst}</CST>`);
        const r = validarXml(xml, "cst.xml");
        const naTabela = buscarCst(TABELAS, cst) !== undefined;
        if (naTabela) {
          expect(codigos(r)).not.toContain("E_CST_DESCONHECIDO");
        } else {
          expect(codigos(r)).toContain("E_CST_DESCONHECIDO");
          expect(r.status).toBe("Reprovada");
        }
      }),
      { numRuns: 100 },
    );
  });

  it("cClassTrib aleatório: prefixo diferente do CST → E_CCLASSTRIB_INCOERENTE", () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 999 }).map((n) => String(n).padStart(3, "0")),
        fc.integer({ min: 0, max: 999 }).map((n) => String(n).padStart(3, "0")),
        (cst, sufixo) => {
          const cc = `${cst}${sufixo}`;
          const xml = NFE_VALIDA.replace(
            /<cClassTrib>\d{6}<\/cClassTrib>/,
            `<cClassTrib>${cc}</cClassTrib>`,
          );
          const r = validarXml(xml, "cc.xml");
          // O fixture válido tem CST 000; se o CST gerado for 000, o prefixo
          // coincide e não há incoerência — nos demais casos há.
          if (cst !== "000") {
            expect(codigos(r)).toContain("E_CCLASSTRIB_INCOERENTE");
          }
        },
      ),
      { numRuns: 100 },
    );
  });
});
