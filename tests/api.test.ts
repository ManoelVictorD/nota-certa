// Testes da camada de acesso (src/lib/api.ts): modo demo no navegador,
// deteccao do runtime Tauri e download de relatorio. Regressao H2
// 19/12/2026: branches da api estavam quase sem cobertura e o ratchet
// de branches (67%) reprovou em 66,91% sem baixar o limiar.

import { afterEach, describe, expect, it, vi } from "vitest";
import {
  baixarRelatorio,
  createNotaApi,
  isTauriRuntime,
  MAX_ARQUIVOS_POR_VARREDURA,
} from "../src/lib/api";
import { EXEMPLO_VALIDO } from "../src/lib/exemplo";
import type { ScanResultado } from "../src/lib/types";
import { TAMANHO_MAXIMO_XML_BYTES } from "../src/lib/validator";

const scanVazio: ScanResultado = {
  versao_tabelas: "1.0.0",
  resumo: {
    total_arquivos: 0,
    aprovadas: 0,
    com_avisos: 0,
    reprovadas: 0,
    total_erros: 0,
    total_avisos: 0,
    ignorados: 0,
  },
  notas: [],
};

afterEach(() => {
  vi.restoreAllMocks();
  Reflect.deleteProperty(window, "__TAURI_INTERNALS__");
  Reflect.deleteProperty(window, "__TAURI__");
});

describe("deteccao de runtime", () => {
  it("sem marcadores do Tauri, o modo e demo", () => {
    expect(isTauriRuntime()).toBe(false);
    expect(createNotaApi().mode).toBe("demo");
  });

  it("com __TAURI_INTERNALS__, o modo e tauri", () => {
    Object.defineProperty(window, "__TAURI_INTERNALS__", {
      value: {},
      configurable: true,
    });
    expect(isTauriRuntime()).toBe(true);
    expect(createNotaApi().mode).toBe("tauri");
  });

  it("com __TAURI__ legado, o modo e tauri", () => {
    Object.defineProperty(window, "__TAURI__", {
      value: {},
      configurable: true,
    });
    expect(isTauriRuntime()).toBe(true);
  });
});

describe("api demo", () => {
  it("infoTabelas devolve as tabelas embarcadas", async () => {
    const info = await createNotaApi().infoTabelas();
    expect(info.versao).toBe("1.0.0");
    expect(info.cst_total).toBe(18);
    expect(info.cclass_trib_total).toBeGreaterThan(0);
  });

  it("validarPasta recusa no navegador com orientacao", async () => {
    await expect(createNotaApi().validarPasta("/tmp/notas")).rejects.toThrow(
      /seletor de arquivos/,
    );
  });

  it("validarXmlTexto valida o exemplo valido", async () => {
    const nota = await createNotaApi().validarXmlTexto(
      EXEMPLO_VALIDO,
      "nfe.xml",
    );
    expect(nota.arquivo).toBe("nfe.xml");
    expect(nota.status).not.toBe("Reprovada");
  });

  it("validarArquivos sem XML devolve resumo vazio e conta ignorados", async () => {
    const scan = await createNotaApi().validarArquivos([
      new File(["texto"], "leia-me.txt"),
      new File(["{}"], "dados.json"),
    ]);
    expect(scan.notas).toEqual([]);
    expect(scan.resumo.total_arquivos).toBe(0);
    expect(scan.resumo.ignorados).toBe(2);
  });

  it("validarArquivos ordena por nome seguro e ignora o caminho", async () => {
    const scan = await createNotaApi().validarArquivos([
      new File([EXEMPLO_VALIDO], "pasta/b-nota.xml"),
      new File([EXEMPLO_VALIDO], "a-nota.xml"),
      new File(["x"], "ignorado.pdf"),
    ]);
    expect(scan.notas.map((n) => n.arquivo)).toEqual([
      "a-nota.xml",
      "b-nota.xml",
    ]);
    expect(scan.resumo.ignorados).toBe(1);
  });

  it("validarArquivos recusa lote acima do teto por varredura", async () => {
    const arquivos = Array.from(
      { length: MAX_ARQUIVOS_POR_VARREDURA + 1 },
      (_, i) => new File(["<x/>"], `nota-${i}.xml`),
    );
    await expect(createNotaApi().validarArquivos(arquivos)).rejects.toThrow(
      /divida em lotes menores/,
    );
  });

  it("arquivo gigante reprova pelo tamanho sem ser lido inteiro", async () => {
    const gigante = new File(["<x/>"], "gigante.xml");
    Object.defineProperty(gigante, "size", {
      value: TAMANHO_MAXIMO_XML_BYTES + 1,
    });
    const scan = await createNotaApi().validarArquivos([gigante]);
    expect(scan.notas).toHaveLength(1);
    expect(scan.notas[0].status).toBe("Reprovada");
    expect(scan.notas[0].arquivo).toBe("gigante.xml");
  });
});

describe("baixarRelatorio", () => {
  it.each(["html", "csv"] as const)(
    "baixa o relatorio %s e revoga a URL do blob",
    (formato) => {
      const criar = vi
        .spyOn(URL, "createObjectURL")
        .mockReturnValue("blob:nota-certa");
      const revogar = vi
        .spyOn(URL, "revokeObjectURL")
        .mockImplementation(() => undefined);
      const clicar = vi
        .spyOn(HTMLAnchorElement.prototype, "click")
        .mockImplementation(() => undefined);
      baixarRelatorio(scanVazio, formato);
      expect(criar).toHaveBeenCalledTimes(1);
      expect(clicar).toHaveBeenCalledTimes(1);
      expect(revogar).toHaveBeenCalledWith("blob:nota-certa");
      expect(document.querySelector("a")).toBeNull();
    },
  );
});
