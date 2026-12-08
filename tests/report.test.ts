// Testes do relatório (CSV/HTML): escape de conteúdo vindo do XML e
// neutralização de injeção de fórmula de planilha.

import { describe, expect, it } from "vitest";
import { paraCsv, paraHtml } from "../src/lib/report";
import type { ScanResultado } from "../src/lib/types";

function scanComEmitente(emitente: string): ScanResultado {
  return {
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
    notas: [
      {
        arquivo: "nfe.xml",
        modelo: "55",
        numero: "1",
        emitente,
        crt: "3",
        status: "Aprovada",
        issues: [],
        itens: [],
      },
    ],
  };
}

describe("relatório HTML", () => {
  it("escapa marcação vinda do XML (nunca injeta HTML)", () => {
    const html = paraHtml(
      scanComEmitente("<script>alert(1)</script>"),
      "1.0.0",
    );
    expect(html).not.toContain("<script>alert(1)</script>");
    expect(html).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
  });

  it("traz a ressalva da SEFAZ e a orientação do contador", () => {
    const html = paraHtml(scanComEmitente("Empresa Exemplo LTDA"), "1.0.0");
    expect(html).toContain("validar não é garantir aceitação pela SEFAZ");
    expect(html).toContain("confirme com o seu contador");
  });
});

describe("relatório CSV", () => {
  it("neutraliza fórmula de planilha no emitente hostil", () => {
    const csv = paraCsv(scanComEmitente("=2+5+cmd|' /C calc'!A0"));
    expect(csv).not.toContain('";=2+5');
    expect(csv).not.toContain(";=2+5");
    expect(csv).toContain("'=2+5");
  });

  it("neutraliza campos que começam com +, - e @", () => {
    expect(paraCsv(scanComEmitente("+2+5"))).toContain("'+2+5");
    expect(paraCsv(scanComEmitente("-2+5"))).toContain("'-2+5");
    expect(paraCsv(scanComEmitente("@2+5"))).toContain("'@2+5");
  });

  it("tem o cabeçalho em pt-BR com separador ;", () => {
    const csv = paraCsv(scanComEmitente("Empresa Exemplo LTDA"));
    expect(csv.split("\r\n")[0]).toBe(
      "arquivo;chave;modelo;numero;emitente;crt;status;item;campo;severidade;codigo;mensagem;sugestao;regra",
    );
  });
});
