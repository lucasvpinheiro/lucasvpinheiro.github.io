// Contorno para Windows com o Controle de Aplicativos (Smart App Control) ativo.
// O Windows bloqueia dois binários nativos do Astro (.node). Este script instala as
// versões WebAssembly dos mesmos pacotes, que o Astro usa sozinho quando o nativo falha.
// Rode depois de cada `npm install`: `npm run fix:windows`. No Linux/CI não é necessário.
import { execSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const version = (pkg) => JSON.parse(readFileSync(`node_modules/${pkg}/package.json`, 'utf8')).version;

const targets = [
  ['@astrojs/compiler-binding-wasm32-wasi', version('@astrojs/compiler-binding')],
  ['@bruits/satteri-wasm32-wasi', version('satteri')],
];

const tmp = mkdtempSync(join(tmpdir(), 'wasm-fallback-'));
for (const [name, ver] of targets) {
  const file = execSync(`npm pack ${name}@${ver} --silent`, { cwd: tmp }).toString().trim().split('\n').pop();
  // Extrai dentro da pasta temporária com caminhos relativos (o tar do Git Bash não lida bem com "C:")
  // e depois copia com o Node.
  execSync(`tar -xzf "${file}"`, { cwd: tmp });
  const dest = resolve('node_modules', name);
  rmSync(dest, { recursive: true, force: true });
  cpSync(join(tmp, 'package'), dest, { recursive: true });
  rmSync(join(tmp, 'package'), { recursive: true, force: true });
  console.log(`ok: ${name}@${ver}`);
}
