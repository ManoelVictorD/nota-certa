/* global process, console */
// frescor-check.mjs — frescor de dados (elevação onda 3, 16/12/2026).
// Lê data/frescor.json (atualizado_em, validade_dias, fonte, natureza) e
// FALHA quando a validade vence: dado vencido nunca é exibido como atual
// em silêncio. Roda no CI e no workflow agendado atualiza-dados.yml.
import { readFileSync } from "node:fs";
const caminho = process.argv[2] ?? "data/frescor.json";
const meta = JSON.parse(readFileSync(caminho, "utf8"));
for (const campo of ["atualizado_em", "validade_dias", "fonte", "natureza"]) {
  if (meta[campo] === undefined || meta[campo] === "") {
    console.error(`ERRO: ${caminho} sem campo obrigatório ${campo}.`);
    process.exit(1);
  }
}
const atualizado = new Date(`${meta.atualizado_em}T00:00:00Z`);
const vence = new Date(atualizado.getTime() + meta.validade_dias * 86400000);
const hoje = new Date();
console.log(`dados: atualizado_em=${meta.atualizado_em} validade=${meta.validade_dias}d vence=${vence.toISOString().slice(0, 10)} fonte=${meta.fonte}`);
if (hoje > vence) {
  console.error("FRESCOR NÃO PASSA: dados vencidos — revisar a fonte, atualizar e registrar nova data.");
  process.exit(1);
}
console.log("OK: dados dentro da validade.");
