// Monta www/ com só o que o jogo usa (para o APK) e confere que nada depende da internet.
// Uso: npm run build:web
import { cpSync, rmSync, mkdirSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, extname } from 'node:path';

const OUT = 'www';
const INCLUDE = ['index.html', 'css', 'src', 'vendor/three', 'assets/textures', 'assets/portraits', 'assets/icon'];

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT);
for (const p of INCLUDE) cpSync(p, join(OUT, p), { recursive: true });

// Conferência offline: nenhum endereço externo em HTML/CSS/JS.
// Exceção conhecida: o namespace XHTML que o Three.js passa para createElementNS (não faz requisição).
const ALLOWED = ['http://www.w3.org/1999/xhtml', 'http://www.w3.org/2000/svg'];
const files = [];
(function walk(d) { for (const f of readdirSync(d)) { const p = join(d, f); statSync(p).isDirectory() ? walk(p) : files.push(p); } })(OUT);
const bad = [];
let bytes = 0;
for (const f of files) {
  bytes += statSync(f).size;
  if (!['.html', '.css', '.js', '.mjs', '.json', '.svg'].includes(extname(f))) continue;
  const text = readFileSync(f, 'utf8');
  for (const m of text.matchAll(/(?:https?:)?\/\/[a-z0-9.-]+\.[a-z]{2,}[^\s"'`)]*/gi)) {
    const url = m[0];
    if (!/^https?:/i.test(url) && !/^\/\/(fonts|cdn|ajax|unpkg)/i.test(url)) continue;   // comentários com "//" não contam
    if (ALLOWED.some((a) => url.startsWith(a))) continue;
    bad.push(`${f}: ${url}`);
  }
  if (/@import\s+url\(|fetch\(\s*['"]https?:/i.test(text)) bad.push(`${f}: import/fetch externo`);
}
console.log(`www/: ${files.length} arquivos, ${(bytes / 1048576).toFixed(1)} MB`);
if (bad.length) { console.error('Endereços externos encontrados:\n' + bad.join('\n')); process.exit(1); }
console.log('Conferência offline: nenhum endereço externo.');
