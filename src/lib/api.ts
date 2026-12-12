// Camada de acesso ao validador.
//
// Duas implementações da mesma interface:
// * **Tauri** — o app desktop real: a pasta é varrida pelo núcleo Rust
//   (o front-end só informa o caminho) e cada XML avulso é validado pelo
//   comando Rust `validar_xml_texto`.
// * **Demo (navegador)** — só para testar a UI no `vite dev`: os arquivos
//   são lidos no navegador e validados pelo validador TypeScript
//   (`src/lib/validator.ts`, espelho do Rust). Os XMLs nunca saem da
//   máquina em nenhum dos dois modos. A UI avisa quando está no modo demo.

import { invoke } from "@tauri-apps/api/core";
import { paraCsv, paraHtml } from "./report";
import { TABELAS } from "./tabelas";
import { agregarResumo, type InfoTabelas, type NotaResultado, type ScanResultado } from "./types";
import { TAMANHO_MAXIMO_XML_BYTES, validarXml } from "./validator";

export const MAX_ARQUIVOS_POR_VARREDURA = 500;

export interface NotaApi {
  readonly mode: "tauri" | "demo";
  infoTabelas(): Promise<InfoTabelas>;
  /** Valida uma pasta inteira (só no modo Tauri — o navegador não vê o disco). */
  validarPasta(caminho: string): Promise<ScanResultado>;
  validarXmlTexto(xml: string, arquivo: string): Promise<NotaResultado>;
  /** Valida os arquivos escolhidos no seletor (pasta ou avulsos). */
  validarArquivos(arquivos: File[]): Promise<ScanResultado>;
}

export function isTauriRuntime(): boolean {
  return (
    typeof window !== "undefined" &&
    ("__TAURI_INTERNALS__" in window || "__TAURI__" in window)
  );
}

function nomeSeguro(file: File): string {
  // Só o nome do arquivo, nunca o caminho (o navegador expõe o caminho
  // relativo da pasta no `webkitRelativePath` — ele não entra no relatório).
  const partes = file.name.split(/[\\/]/);
  return partes[partes.length - 1] || "arquivo.xml";
}

function ordenarPorNome(arquivos: File[]): File[] {
  return [...arquivos].sort((a, b) =>
    nomeSeguro(a).localeCompare(nomeSeguro(b), "pt-BR"),
  );
}

const apiTauri: NotaApi = {
  mode: "tauri",
  async infoTabelas(): Promise<InfoTabelas> {
    return invoke<InfoTabelas>("info_tabelas");
  },
  async validarPasta(caminho: string): Promise<ScanResultado> {
    return invoke<ScanResultado>("validar_pasta", { caminho });
  },
  async validarXmlTexto(xml: string, arquivo: string): Promise<NotaResultado> {
    return invoke<NotaResultado>("validar_xml_texto", { xml, arquivo });
  },
  async validarArquivos(arquivos: File[]): Promise<ScanResultado> {
    const xmls = ordenarPorNome(
      arquivos.filter((f) => f.name.toLowerCase().endsWith(".xml")),
    );
    const ignorados = arquivos.length - xmls.length;
    if (xmls.length === 0) {
      return {
        versao_tabelas: TABELAS.versao,
        resumo: agregarResumo([], ignorados),
        notas: [],
      };
    }
    if (xmls.length > MAX_ARQUIVOS_POR_VARREDURA) {
      throw new Error(
        `a pasta tem mais de ${MAX_ARQUIVOS_POR_VARREDURA} arquivos XML — divida em lotes menores.`,
      );
    }
    const notas: NotaResultado[] = [];
    for (const file of xmls) {
      // Tamanho antes de ler (A20): arquivo gigante não vai para a memória.
      if (file.size > TAMANHO_MAXIMO_XML_BYTES) {
        notas.push(
          validarXml("x".repeat(TAMANHO_MAXIMO_XML_BYTES + 1), nomeSeguro(file), TABELAS),
        );
        continue;
      }
      const texto = await file.text();
      notas.push(await this.validarXmlTexto(texto, nomeSeguro(file)));
    }
    return {
      versao_tabelas: TABELAS.versao,
      resumo: agregarResumo(notas, ignorados),
      notas,
    };
  },
};

const apiDemo: NotaApi = {
  mode: "demo",
  async infoTabelas(): Promise<InfoTabelas> {
    return {
      versao: TABELAS.versao,
      versao_fonte: TABELAS.versao_fonte,
      fonte: TABELAS.fonte,
      atualizado_em: TABELAS.atualizado_em,
      conferido_em: TABELAS.conferido_em,
      cst_total: TABELAS.cst.length,
      cclass_trib_total: TABELAS.cclass_trib.length,
      aviso: TABELAS.aviso,
    };
  },
  async validarPasta(): Promise<ScanResultado> {
    throw new Error(
      "no modo navegador não há acesso a pastas do disco — escolha a pasta no seletor de arquivos abaixo.",
    );
  },
  async validarXmlTexto(xml: string, arquivo: string): Promise<NotaResultado> {
    return validarXml(xml, arquivo, TABELAS);
  },
  async validarArquivos(arquivos: File[]): Promise<ScanResultado> {
    const xmls = ordenarPorNome(
      arquivos.filter((f) => f.name.toLowerCase().endsWith(".xml")),
    );
    const ignorados = arquivos.length - xmls.length;
    if (xmls.length === 0) {
      return {
        versao_tabelas: TABELAS.versao,
        resumo: agregarResumo([], ignorados),
        notas: [],
      };
    }
    if (xmls.length > MAX_ARQUIVOS_POR_VARREDURA) {
      throw new Error(
        `a pasta tem mais de ${MAX_ARQUIVOS_POR_VARREDURA} arquivos XML — divida em lotes menores.`,
      );
    }
    const notas: NotaResultado[] = [];
    for (const file of xmls) {
      if (file.size > TAMANHO_MAXIMO_XML_BYTES) {
        notas.push(
          validarXml("x".repeat(TAMANHO_MAXIMO_XML_BYTES + 1), nomeSeguro(file), TABELAS),
        );
        continue;
      }
      const texto = await file.text();
      notas.push(validarXml(texto, nomeSeguro(file), TABELAS));
    }
    return {
      versao_tabelas: TABELAS.versao,
      resumo: agregarResumo(notas, ignorados),
      notas,
    };
  },
};

export function createNotaApi(): NotaApi {
  return isTauriRuntime() ? apiTauri : apiDemo;
}

/** Baixa o relatório (o navegador/Tauri salva no Downloads do usuário). */
export function baixarRelatorio(scan: ScanResultado, formato: "html" | "csv"): void {
  const conteudo =
    formato === "html" ? paraHtml(scan, scan.versao_tabelas) : paraCsv(scan);
  const tipo = formato === "html" ? "text/html" : "text/csv";
  const blob = new Blob([conteudo], { type: `${tipo};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `nota-certa-relatorio.${formato}`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
