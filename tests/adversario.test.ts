import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { paraCsv, paraHtml } from "../src/lib/report";
import type { ScanResultado } from "../src/lib/types";
import { validarXml } from "../src/lib/validator";

// O XML mínimo dos vetores é o fixture válido (empresa fictícia).
// O Vitest roda com o cwd na raiz do projeto.
const NFE_MINIMA: string = readFileSync(
  join(process.cwd(), "fixtures", "nfe-valida.xml"),
  "utf-8",
);

describe("vetor 1: XXE e billion laughs", () => {
  it("entidade externa (file://) é recusada antes do parse", () => {
    const xxe = NFE_MINIMA.replace(
      '<?xml version="1.0" encoding="UTF-8"?>',
      `<?xml version="1.0" encoding="UTF-8"?><!DOCTYPE NFe [<!ENTITY xxe SYSTEM "file:///etc/passwd">]>`,
    ).replace("Empresa Exemplo LTDA", "&xxe;");
    const r = validarXml(xxe, "xxe.xml");
    expect(r.status).toBe("Reprovada");
    expect(r.issues[0].codigo).toBe("E_ENTIDADE_XML");
    expect(JSON.stringify(r)).not.toContain("root:");
  });

  it("entidades aninhadas (billion laughs) são recusadas do mesmo jeito", () => {
    const lol = `<?xml version="1.0"?><!DOCTYPE lolz [
      <!ENTITY lol "lollollollollollollollollollol">
      <!ENTITY lol2 "&lol;&lol;&lol;&lol;&lol;&lol;&lol;&lol;&lol;&lol;">
    ]><nfeProc><NFe><infNFe Id="NFe1"><ide><mod>55</mod></ide></infNFe></NFe></nfeProc>`;
    const r = validarXml(lol, "lol.xml");
    expect(r.issues[0].codigo).toBe("E_ENTIDADE_XML");
  });

  it("DOCTYPE sem ENTITY não é recusado por si só (não há o que expandir)", () => {
    const doctype = NFE_MINIMA.replace(
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<?xml version="1.0" encoding="UTF-8"?><!DOCTYPE nfeProc>',
    );
    const r = validarXml(doctype, "doctype.xml");
    expect(r.status).toBe("Aprovada");
  });
});

describe("vetor 2: XML gigante e malformado", () => {
  it("XML de 6 MB é recusado sem travar", () => {
    const r = validarXml(" ".repeat(6_000_000), "gigante.xml");
    expect(r.status).toBe("Reprovada");
    expect(r.issues[0].codigo).toBe("E_ARQUIVO_GRANDE");
  });

  it("XML truncado no meio de uma tag é reprovado", () => {
    const r = validarXml(NFE_MINIMA.slice(0, 200), "truncado.xml");
    expect(r.status).toBe("Reprovada");
    expect(r.issues[0].codigo).toBe("E_XML_MALFORMADO");
  });

  it("texto que não é XML é reprovado", () => {
    const r = validarXml("isto não é xml nem nota", "texto.txt");
    expect(r.status).toBe("Reprovada");
  });
});

describe("vetor 3: nome de arquivo hostil", () => {
  it("nome com ../ é só um nome — nunca vira caminho", () => {
    const r = validarXml(NFE_MINIMA, "../../etc/passwd.xml");
    expect(r.arquivo).toBe("../../etc/passwd.xml");
    expect(r.status).toBe("Aprovada");
  });
});

describe("vetor 4: conteúdo hostil no XML não vaza para o relatório", () => {
  it("emitente com <img onerror> sai escapado no HTML e neutro no CSV", () => {
    // O emitente hostil vem como texto escapado no XML (entidades), para
    // que o parser o leia como texto — como marcação solta, ele viraria
    // elemento filho e não texto do emitente.
    const hostil = NFE_MINIMA.replace(
      "Empresa Exemplo LTDA",
      "&lt;img src=x onerror=alert(1)&gt;",
    );
    const r = validarXml(hostil, "hostil.xml");
    const scan: ScanResultado = {
      versao_tabelas: "1.0.0",
      resumo: {
        total_arquivos: 1,
        aprovadas: 1,
        com_avisos: 0,
        reprovadas: 0,
        total_erros: 0,
        total_avisos: 0,
        ignorados: 0,
      },
      notas: [r],
    };
    expect(paraHtml(scan, "1.0.0")).not.toContain("<img src=x onerror=alert(1)>");
    expect(paraHtml(scan, "1.0.0")).toContain("&lt;img src=x onerror=alert(1)&gt;");
    // No CSV o texto fica como dado (entre aspas), não como marcação.
    expect(paraCsv(scan)).toContain("<img src=x onerror=alert(1)>");
  });
});

describe("vetor 5: vBC hostil", () => {
  it("vBC negativo é erro; vBC com texto é erro; vBC ausente é aviso", () => {
    const negativo = validarXml(
      NFE_MINIMA.replace("<vBC>100.00</vBC>", "<vBC>-5</vBC>"),
      "neg.xml",
    );
    expect(negativo.issues.length + negativo.itens[0].issues.length).toBeGreaterThan(0);
    expect(negativo.itens[0].issues[0].codigo).toBe("E_VBC_INVALIDO");

    const texto = validarXml(
      NFE_MINIMA.replace("<vBC>100.00</vBC>", "<vBC>abc</vBC>"),
      "txt.xml",
    );
    expect(texto.itens[0].issues[0].codigo).toBe("E_VBC_INVALIDO");

    const ausente = validarXml(
      NFE_MINIMA.replace("<vBC>100.00</vBC>", ""),
      "sem.xml",
    );
    expect(ausente.status).toBe("ComAvisos");
    expect(ausente.itens[0].issues[0].codigo).toBe("A_VBC_AUSENTE");
  });
});

describe("regressao xss-through-dom e DOCTYPE (CodeQL 19/12/2026)", () => {
  it("DOCTYPE com subconjunto interno sem ENTITY e recusado", () => {
    const hostil = NFE_MINIMA.replace(
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<?xml version="1.0" encoding="UTF-8"?><!DOCTYPE nfeProc [<!ELEMENT nfeProc ANY>]>',
    );
    expect(validarXml(hostil, "doctype-subset.xml").status).toBe("Reprovada");
  });

  it("DOCTYPE SYSTEM externo e recusado sem buscar nada", () => {
    const hostil = NFE_MINIMA.replace(
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<?xml version="1.0" encoding="UTF-8"?><!DOCTYPE nfeProc SYSTEM "https://exemplo.invalid/x.dtd">',
    );
    expect(validarXml(hostil, "doctype-system.xml").status).toBe("Reprovada");
  });

  it("conteudo do XML nunca vira DOM: sem DOMParser nem innerHTML no validador", () => {
    const fonte = readFileSync(join(process.cwd(), "src/lib/validator.ts"), "utf-8");
    expect(fonte).not.toContain("DOMParser");
    expect(fonte).not.toContain("innerHTML");
    expect(fonte).toContain("analisarXml");
  });
});
