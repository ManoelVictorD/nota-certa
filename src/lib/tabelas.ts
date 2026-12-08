// Tabelas oficiais embarcadas — a MESMA fonte de verdade do núcleo Rust
// (`src-tauri/core/src/tables.rs` lê este arquivo em tempo de compilação).
//
// Fonte: Informe Técnico 2025.002 (Portal Nacional da NF-e / Portal da
// Conformidade Fácil — SVRS). A lista de CST está completa (18 códigos).
// A lista de cClassTrib é um SUBCONJUNTO VERIFICADO (31 dos 173 códigos
// oficiais): um cClassTrib fora dela gera AVISO, nunca erro.

import dados from "../data/tabelas-ibs-cbs.json";

export interface Cst {
  codigo: string;
  nome: string;
  descricao: string;
  ativo: boolean;
  exige_valores: boolean;
}

export interface CClassTrib {
  codigo: string;
  cst: string;
  descricao: string;
}

export interface Tabelas {
  versao: string;
  versao_fonte: string;
  fonte: string;
  atualizado_em: string;
  conferido_em: string;
  resumo_fonte: string;
  aviso: string;
  cst: Cst[];
  cclass_trib: CClassTrib[];
}

export const TABELAS: Tabelas = dados as unknown as Tabelas;

export function buscarCst(tabelas: Tabelas, codigo: string): Cst | undefined {
  return tabelas.cst.find((c) => c.codigo === codigo);
}

export function buscarCClassTrib(
  tabelas: Tabelas,
  codigo: string,
): CClassTrib | undefined {
  return tabelas.cclass_trib.find((c) => c.codigo === codigo);
}
