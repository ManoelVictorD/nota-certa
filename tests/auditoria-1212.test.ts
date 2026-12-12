import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { validarXml } from "../src/lib/validator";

const base = readFileSync(join(process.cwd(), "fixtures", "nfe-valida.xml"), "utf-8");

function codigos(xml: string): string[] {
  const r = validarXml(xml, "teste.xml");
  return [...r.issues, ...r.itens.flatMap((i) => i.issues)].map((i) => i.codigo);
}

describe("auditoria 12/12", () => {
  it("nota sem itens não é aprovada", () => {
    const semItens = base.replace(/<det[\s\S]*?<\/det>/g, "");
    expect(codigos(semItens)).toContain("E_SEM_ITENS");
    expect(validarXml(semItens, "x.xml").status).toBe("Reprovada");
  });
  it("CRT inválido é erro e não rebaixa obrigatoriedade", () => {
    const crt9 = base.replace(/<CRT>3<\/CRT>/, "<CRT>9</CRT>");
    expect(codigos(crt9)).toContain("E_CRT_INVALIDO");
  });
  it("vBC fora do formato decimal é erro", () => {
    for (const v of ["inf", "0x10", "1e999", ".5", "5."]) {
      const xml = base.replace(/<vBC>[^<]*<\/vBC>/, `<vBC>${v}</vBC>`);
      if (xml !== base) expect(codigos(xml)).toContain("E_VBC_INVALIDO");
    }
  });
});
