// Gera o PDF da apresentação "Frota sob a lupa" a partir da página de slides.
// Precisa do servidor rodando (npm run dev) e do Edge ou do Chrome instalados.
//
//   node scripts/gerar-pdf-apresentacao.mjs [url]
//
// Saída: public/apresentacoes/frota-sob-a-lupa.pdf

import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, statSync } from 'node:fs';
import { resolve } from 'node:path';

const url = process.argv[2] ?? 'http://localhost:4321/laboratorio/logistica-frota/apresentacao/';
const saida = resolve('public/apresentacoes/frota-sob-a-lupa.pdf');

const navegadores = [
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
];
const navegador = navegadores.find((n) => existsSync(n));
if (!navegador) throw new Error('Edge ou Chrome não encontrado.');

mkdirSync('public/apresentacoes', { recursive: true });
execFileSync(navegador, [
  '--headless=new',
  '--disable-gpu',
  '--no-pdf-header-footer',
  '--virtual-time-budget=8000',
  `--print-to-pdf=${saida}`,
  url,
]);
console.log(`PDF gerado: ${saida} (${Math.round(statSync(saida).size / 1024)} KB)`);
