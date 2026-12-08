// Tipos compartilhados com o núcleo Rust (`src-tauri/core/src/model.rs`).
// Os nomes de campo e os códigos de achado são idênticos nos dois lados,
// para que o validador TypeScript (modo navegador) e o Rust (modo desktop)
// concordem sobre o mesmo XML.

export type Severidade = "erro" | "aviso";

export type StatusNota = "Aprovada" | "ComAvisos" | "Reprovada";

export interface Issue {
  codigo: string;
  severidade: Severidade;
  campo: string;
  mensagem: string;
  sugestao: string;
  regra?: string;
}

export interface ItemResultado {
  n_item: number;
  x_prod?: string;
  cst?: string;
  cclass_trib?: string;
  issues: Issue[];
}

export interface NotaResultado {
  arquivo: string;
  chave?: string;
  modelo?: string;
  numero?: string;
  dh_emi?: string;
  emitente?: string;
  crt?: string;
  status: StatusNota;
  issues: Issue[];
  itens: ItemResultado[];
}

export interface Resumo {
  total_arquivos: number;
  aprovadas: number;
  com_avisos: number;
  reprovadas: number;
  total_erros: number;
  total_avisos: number;
  ignorados: number;
}

export interface ScanResultado {
  versao_tabelas: string;
  resumo: Resumo;
  notas: NotaResultado[];
}

export interface InfoTabelas {
  versao: string;
  versao_fonte: string;
  fonte: string;
  atualizado_em: string;
  conferido_em: string;
  cst_total: number;
  cclass_trib_total: number;
  aviso: string;
}

export function totalErros(nota: NotaResultado): number {
  const deItens = nota.itens.reduce(
    (acc, item) => acc + item.issues.filter((i) => i.severidade === "erro").length,
    0,
  );
  return deItens + nota.issues.filter((i) => i.severidade === "erro").length;
}

export function totalAvisos(nota: NotaResultado): number {
  const deItens = nota.itens.reduce(
    (acc, item) => acc + item.issues.filter((i) => i.severidade === "aviso").length,
    0,
  );
  return deItens + nota.issues.filter((i) => i.severidade === "aviso").length;
}

export function agregarResumo(notas: NotaResultado[], ignorados: number): Resumo {
  return {
    total_arquivos: notas.length,
    aprovadas: notas.filter((n) => n.status === "Aprovada").length,
    com_avisos: notas.filter((n) => n.status === "ComAvisos").length,
    reprovadas: notas.filter((n) => n.status === "Reprovada").length,
    total_erros: notas.reduce((acc, n) => acc + totalErros(n), 0),
    total_avisos: notas.reduce((acc, n) => acc + totalAvisos(n), 0),
    ignorados,
  };
}
