#!/usr/bin/env node
// update-tabelas.mjs — conferência e atualização das tabelas oficiais
// embarcadas (`src/data/tabelas-ibs-cbs.json`).
//
// Fonte: Informe Técnico 2025.002 (Portal Nacional da NF-e / Portal da
// Conformidade Fácil — SVRS). A lista de CST está completa (18 códigos).
// A lista de cClassTrib embarcada é um SUBCONJUNTO VERIFICADO (31 dos 173
// códigos oficiais): só entra código cuja descrição foi conferida contra a
// fonte — um código fora da lista gera AVISO no validador, nunca erro.
//
// POR QUE NÃO HÁ DOWNLOAD AUTOMÁTICO: o Portal da Conformidade Fácil não
// publica as tabelas num endpoint estável e legível por máquina (o Informe
// Técnico é um documento oficial versionado, v1.70/v1.71). Baixar e aplicar
// uma tabela sem conferência humana seria pior que a tabela atual: um CST
// errado aplicado em lote reprova notas certas. Por isso este comando
// VALIDA a tabela embarcada e orienta a atualização manual conferida —
// nunca aplica nada sozinho.
//
// Uso:
//   npm run tabelas:checar     — valida a tabela embarcada (usado no CI)
//   npm run tabelas:atualizar  — valida + mostra o passo a passo de atualização
//
// Para atualizar (manual, conferido):
//   1. Abra o Portal da Conformidade Fácil e confira a versão vigente do
//      Informe Técnico 2025.002 (CST do IBS/CBS e cClassTrib).
//   2. Edite `src/data/tabelas-ibs-cbs.json`: atualize `versao` (semver),
//      `versao_fonte`, `atualizado_em` e `conferido_em`, e os códigos novos.
//   3. Rode `npm run tabelas:checar` e `npm test` — os testes de paridade
//      (Rust + TypeScript) travam a cobertura mínima esperada.

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const ARQUIVO = fileURLToPath(
  new URL("../src/data/tabelas-ibs-cbs.json", import.meta.url),
);
const modoCheck = process.argv.includes("--check");

function falha(mensagem) {
  console.error(`ERRO: ${mensagem}`);
  process.exit(1);
}

let tabelas;
try {
  tabelas = JSON.parse(readFileSync(ARQUIVO, "utf-8"));
} catch (e) {
  falha(`não foi possível ler ${ARQUIVO}: ${e.message}`);
}

const erros = [];
if (typeof tabelas.versao !== "string" || !/^\d+\.\d+\.\d+$/.test(tabelas.versao)) {
  erros.push("versao fora do formato semver (ex.: 1.0.0)");
}
if (!Array.isArray(tabelas.cst) || tabelas.cst.length !== 18) {
  erros.push(
    `a lista de CST tem ${tabelas.cst?.length ?? 0} códigos — a oficial tem 18`,
  );
}
const codigosCst = new Set((tabelas.cst ?? []).map((c) => c.codigo));
for (const c of tabelas.cst ?? []) {
  if (!/^\d{3}$/.test(c.codigo)) erros.push(`CST fora do formato: ${c.codigo}`);
  if (typeof c.ativo !== "boolean") erros.push(`CST sem flag ativo: ${c.codigo}`);
  if (typeof c.exige_valores !== "boolean") {
    erros.push(`CST sem flag exige_valores: ${c.codigo}`);
  }
}
if (!Array.isArray(tabelas.cclass_trib) || tabelas.cclass_trib.length === 0) {
  erros.push("a lista de cClassTrib está vazia");
}
for (const cc of tabelas.cclass_trib ?? []) {
  if (!/^\d{6}$/.test(cc.codigo)) {
    erros.push(`cClassTrib fora do formato: ${cc.codigo}`);
  } else if (cc.codigo.slice(0, 3) !== cc.cst) {
    erros.push(
      `cClassTrib ${cc.codigo} incoerente com o CST ${cc.cst} (os 3 primeiros dígitos repetem o CST)`,
    );
  }
  if (!codigosCst.has(cc.cst)) {
    erros.push(`cClassTrib ${cc.codigo} aponta para CST inexistente: ${cc.cst}`);
  }
}
if (typeof tabelas.fonte !== "string" || !tabelas.fonte.includes("2025.002")) {
  erros.push("fonte ausente ou sem referência ao Informe Técnico 2025.002");
}
if (typeof tabelas.aviso !== "string" || !tabelas.aviso.includes("SUBCONJUNTO")) {
  erros.push("aviso sobre o subconjunto verificado ausente");
}

if (erros.length > 0) {
  for (const e of erros) console.error(`ERRO: ${e}`);
  process.exit(1);
}

console.log(`Tabelas OK — versão ${tabelas.versao} (${tabelas.versao_fonte}).`);
console.log(`  CST: ${tabelas.cst.length} códigos (lista completa).`);
console.log(
  `  cClassTrib: ${tabelas.cclass_trib.length} códigos (subconjunto verificado dos 173 oficiais).`,
);
console.log(`  Fonte: ${tabelas.fonte}.`);
console.log(`  Conferido em: ${tabelas.conferido_em}.`);
if (!modoCheck) {
  console.log("");
  console.log("Para atualizar: confira a versão vigente do Informe Técnico");
  console.log("2025.002 no Portal da Conformidade Fácil e edite");
  console.log("src/data/tabelas-ibs-cbs.json (ver o cabeçalho deste script).");
}
