// Gera SHA256SUMS.txt com os hashes dos instaladores gerados pelo Tauri.
//
// Uso: node scripts/hash-bundles.mjs
// Lê src-tauri/target/release/bundle/ e grava SHA256SUMS.txt dentro dele,
// para viajar junto com o artefato "instaladores-<so>" do CI. Só entram os
// arquivos-instaladores (.AppImage, .deb, .rpm, .msi, .exe, .dmg) — os
// diretórios extraídos (.AppDir, .app, deb/<pacote>/, rpm/<pacote>/) ficam
// de fora, porque não são o artefato que o usuário baixa.
// Falha (exit 1) se o diretório não existir ou nenhum instalador for achado.
import { createHash } from "node:crypto";
import { readdir, readFile, writeFile, stat } from "node:fs/promises";
import { join, relative, resolve } from "node:path";

const BUNDLE_DIR = resolve("src-tauri/target/release/bundle");
const OUT = join(BUNDLE_DIR, "SHA256SUMS.txt");
const INSTALLER_EXTS = [".AppImage", ".deb", ".rpm", ".msi", ".exe", ".dmg"];

async function walk(dir, out) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      // Diretórios extraídos do empacotamento, não instaladores.
      if (/\.AppDir$|\.app$/.test(entry.name)) continue;
      await walk(full, out);
    } else if (INSTALLER_EXTS.some((ext) => entry.name.endsWith(ext))) {
      out.push(full);
    }
  }
  return out;
}

const files = (await walk(BUNDLE_DIR, [])).sort();
if (files.length === 0) {
  console.error(`hash-bundles: nenhum instalador em ${BUNDLE_DIR}`);
  process.exit(1);
}

const lines = [];
for (const file of files) {
  const hash = createHash("sha256").update(await readFile(file)).digest("hex");
  lines.push(`${hash}  ${relative(BUNDLE_DIR, file).replaceAll("\\", "/")}`);
}
await writeFile(OUT, lines.join("\n") + "\n", "utf8");
console.log(`hash-bundles: ${files.length} instalador(es) -> ${OUT}`);
for (const line of lines) console.log(`  ${line}`);
