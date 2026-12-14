#!/usr/bin/env node
// Regressão em grupos (npm run test:all). Ordem por prioridade: críticas → saves → NPCs → mundo → iluminação.
//
// - Testes de unidade (node --test): sempre rodam (segundos).
// - Percursos no navegador (tests/e2e/*.cjs, Playwright): os marcados "sempre" rodam toda vez (fumaça: se o jogo quebrar em qualquer
//   lugar, eles pegam). Os outros são pulados só se NADA do que exercitam mudou desde a última aprovação (impressão digital
//   = hash do script + dos arquivos das áreas que ele usa). `--all` roda tudo. Aprovações em tests/e2e/out/.aprovados.json.
// - Acompanhamento: a cada 20 s mostra o que está rodando e há quanto tempo sem saída; sem saída por 120 s = "possivelmente travado";
//   600 s = interrompido ("bloqueado"). Sem Playwright = "pendente (dependência ausente)".
// - Paralelo: --jobs N (padrão 2) dentro de cada grupo. Com mais de 1, FPS impresso pelos scripts NÃO é medição (CPU dividida).
// - Relatório final: aprovados, falharam, pulados, pendentes, por categoria; cópia em tests/e2e/out/relatorio.md.

import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { createRequire } from 'node:module';

const ROOT = new URL('..', import.meta.url).pathname.replace(/\/$/, '');
const OUT = join(ROOT, 'tests/e2e/out');
const STATE = join(OUT, '.aprovados.json');
const args = process.argv.slice(2);
const ALL = args.includes('--all');
const JOBS = +(args.find((a) => a.startsWith('--jobs='))?.split('=')[1] || 2);
const ONLY = args.find((a) => a.startsWith('--only='))?.split('=')[1];        // ex.: --only=luz,saves
const STALL = 120, TIMEOUT = 600;

// Áreas do código que cada percurso exercita (para decidir se dá para pular).
const BASE = ['index.html', 'css', 'vendor', 'src/main.js', 'src/core', 'src/ui', 'src/input', 'src/player', 'src/camera', 'src/settings',
  'src/save', 'src/world/builder.js', 'src/world/region.js', 'src/world/geometry.js', 'src/world/textures.js', 'src/world/sectorManager.js',
  'src/world/props.js', 'src/world/regions.js', 'src/world/daylight.js', 'src/world/pickups.js', 'src/world/navgraph.js'];
const NPC = ['src/npc', 'src/missions', 'src/events', 'src/economy', 'src/inventory', 'src/interaction', 'src/world/regions', 'src/world/sectors', 'assets/portraits'];
const MUNDO = ['src/world', 'src/activities', 'src/audio', 'src/inventory', 'src/interaction', 'src/crafting', 'src/needs', 'src/npc', 'src/events', 'src/economy', 'src/missions'];
const LUZ = ['src/world', 'assets/textures'];

const CATEGORIES = [
  { id: 'criticas', name: 'Críticas (jogo abre, anda, sobrevive, salva)',
    unit: ['survival', 'save', 'clock'],
    e2e: [{ s: 'flow', always: true }, { s: 'savetest', always: true }, { s: 'ctxtest', areas: LUZ }] },
  { id: 'saves', name: 'Compatibilidade de saves (etapa 9 → atual)',
    unit: ['saveCompat'],
    e2e: [{ s: 'savecompat', always: true }] },
  { id: 'npcs', name: 'NPCs: caminhos, conversas e missões',
    unit: ['npc', 'missions', 'santaTeresa', 'characters', 'bodyGenerator', 'figurantes', 'animais', 'kelly', 'vao', 'substancias', 'anselmo', 'balanco117a', 'fama'],
    e2e: [{ s: 'npcflow', areas: NPC }, { s: 'missionflow', a: 'A', areas: NPC }, { s: 'missionflow', a: 'B', areas: NPC },
      { s: 'st103', a: 'A', areas: NPC }, { s: 'st103', a: 'B', areas: NPC }, { s: 'npccount', areas: NPC }, { s: 'animacao', areas: NPC }, { s: 'personagem', areas: NPC }, { s: 'figurante', areas: NPC }, { s: 'populacao', areas: NPC }, { s: 'kelly', areas: NPC }, { s: 'vaonoite', areas: NPC }, { s: 'substancias', areas: NPC }, { s: 'anselmo', areas: NPC }, { s: 'fama', areas: NPC }] },
  { id: 'mundo', name: 'Sistemas do mundo (regiões, viagens, memória, atividades, ritmo, preenchimento 11.4)',
    unit: ['regions', 'activities', 'mapFill'],
    e2e: [{ s: 'regiontest', areas: MUNDO }, { s: 'vao', areas: MUNDO }, { s: 'sttest', areas: MUNDO }, { s: 'stloop', areas: MUNDO }, { s: 'st104', areas: MUNDO },
      { s: 'ratetest', areas: MUNDO }] },
  { id: 'economia', name: 'Economia 11.5 + reaparecimento 11.10 (dinheiro, ferro-velho, compras, estoque das trocas, farming, zonas)',
    unit: ['economy', 'farming', 'respawn'],
    e2e: [{ s: 'economia', areas: [...NPC, 'src/ui', 'src/core', 'src/save'] }, { s: 'respawn', areas: ['src/world', 'src/core', 'src/interaction'] }] },
  { id: 'luz', name: 'Céu, luz e clima 11.1-11.3 (ciclo de luz, Sol e Lua, luzes da cidade, nuvens, chuva, pássaros e aviões)',
    unit: ['daylight', 'clouds', 'weather', 'skyLife'],
    e2e: [{ s: 'daylight', areas: LUZ }, { s: 'sky', areas: LUZ }, { s: 'citylights', areas: LUZ }, { s: 'clouds', areas: [...LUZ, 'src/settings'] },
      { s: 'weather', areas: [...LUZ, 'src/settings', 'src/weather', 'src/events', 'src/needs', 'src/activities', 'src/audio'] },
      { s: 'rainfx', areas: [...LUZ, 'src/settings', 'src/weather'] },
      { s: 'skylife', areas: LUZ }] },
];

// ---------- utilidades ----------
const C = process.stdout.isTTY ? { ok: '\x1b[32m', no: '\x1b[31m', dim: '\x1b[2m', y: '\x1b[33m', b: '\x1b[1m', r: '\x1b[0m' } : { ok: '', no: '', dim: '', y: '', b: '', r: '' };
const t0 = Date.now();
const secs = (ms) => `${Math.round(ms / 1000)}s`;
const log = (s) => console.log(s);
function files(p) {
  const abs = join(ROOT, p);
  if (!existsSync(abs)) return [];
  if (statSync(abs).isFile()) return [abs];
  return readdirSync(abs, { withFileTypes: true }).flatMap((d) => files(join(p, d.name)));
}
function fingerprint(test) {
  const h = createHash('sha256');
  const list = [join(ROOT, 'tests/e2e', test.s + '.cjs'), ...new Set([...BASE, ...(test.areas || [])].flatMap(files))].sort();
  for (const f of list) { h.update(relative(ROOT, f)); h.update(readFileSync(f)); }
  return h.digest('hex').slice(0, 12);
}
const label = (t) => t.s + (t.a ? ' ' + t.a : '');
const approved = existsSync(STATE) ? JSON.parse(readFileSync(STATE, 'utf8')) : {};
mkdirSync(OUT, { recursive: true });

let playwrightOk = true;
try { createRequire(join(ROOT, 'tests/e2e/x.cjs')).resolve('playwright'); } catch { playwrightOk = false; }

// ---------- execução ----------
function run(cmd, argv, { cwd = OUT, name }) {
  return new Promise((done) => {
    const p = spawn(cmd, argv, { cwd, env: process.env });
    const job = { name, start: Date.now(), last: Date.now(), out: '', p, warned: false };
    running.add(job);
    const take = (d) => { job.out += d; job.last = Date.now(); };
    p.stdout.on('data', take); p.stderr.on('data', take);
    const kill = setTimeout(() => { job.timedOut = true; p.kill('SIGKILL'); }, TIMEOUT * 1000);
    p.on('close', (code) => { clearTimeout(kill); running.delete(job); done({ code, out: job.out, ms: Date.now() - job.start, timedOut: job.timedOut }); });
  });
}
const running = new Set();
const monitor = setInterval(() => {
  for (const j of running) {
    const idle = (Date.now() - j.last) / 1000, el = secs(Date.now() - j.start);
    const tail = j.out.trim().split('\n').pop()?.slice(0, 70) || '';
    if (idle > STALL) log(`  ${C.y}⏳ ${j.name}: ${el} rodando, sem saída há ${Math.round(idle)}s → possivelmente travado (interrompe em ${TIMEOUT}s)${C.r}`);
    else log(`  ${C.dim}… ${j.name}: rodando há ${el} (última saída há ${Math.round(idle)}s: "${tail}")${C.r}`);
  }
}, 20000);

async function pool(items, n, fn) {
  const out = new Array(items.length);
  let i = 0;
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => { while (i < items.length) { const k = i++; out[k] = await fn(items[k]); } }));
  return out;
}

const results = [];   // { cat, kind, name, status: aprovado|falhou|pulado|pendente, detail, ms }
function report(r) {
  results.push(r);
  const mark = { aprovado: `${C.ok}✔`, falhou: `${C.no}✘`, pulado: `${C.dim}↷`, pendente: `${C.y}…` }[r.status];
  log(`  ${mark} ${r.kind === 'unit' ? 'unidade' : 'navegador'} · ${r.name}${C.r}  ${C.dim}${r.ms != null ? secs(r.ms) + ' · ' : ''}${r.detail || ''}${C.r}`);
}

// Nenhum arquivo de teste fica de fora sem aviso: arquivo de unidade sem categoria vai para "Outros".
const listed = new Set(CATEGORIES.flatMap((c) => c.unit));
const orphan = readdirSync(join(ROOT, 'tests')).filter((f) => f.endsWith('.test.js')).map((f) => f.replace('.test.js', '')).filter((f) => !listed.has(f));
if (orphan.length) CATEGORIES.push({ id: 'outros', name: 'Outros (testes sem categoria)', unit: orphan, e2e: [] });

for (const cat of CATEGORIES) {
  if (ONLY && !ONLY.split(',').includes(cat.id)) continue;
  log(`\n${C.b}▶ ${cat.name}${C.r}`);
  // Unidade: um processo para os arquivos da categoria
  const ufiles = cat.unit.map((u) => `tests/${u}.test.js`);
  const u = await run('node', ['--test', ...ufiles], { cwd: ROOT, name: 'unidade ' + cat.id });
  const pass = +(u.out.match(/^# pass (\d+)/m)?.[1] || 0), fail = +(u.out.match(/^# fail (\d+)/m)?.[1] || 0);
  const bad = [...u.out.matchAll(/^not ok \d+ - (.*)$/gm)].map((m) => m[1]).filter((n) => !n.startsWith('tests/'));
  if (u.code === 0 && fail === 0) report({ cat: cat.id, kind: 'unit', name: `${cat.unit.join(', ')} (${pass} testes)`, status: 'aprovado', ms: u.ms });
  else { writeFileSync(join(OUT, `unidade-${cat.id}.log`), u.out); report({ cat: cat.id, kind: 'unit', name: `${cat.unit.join(', ')}`, status: 'falhou', ms: u.ms, detail: `${fail} falha(s): ${bad.slice(0, 3).join(' | ')} → out/unidade-${cat.id}.log` }); }

  // Navegador
  await pool(cat.e2e, JOBS, async (t) => {
    const name = label(t);
    if (!playwrightOk) return report({ cat: cat.id, kind: 'e2e', name, status: 'pendente', detail: 'dependência ausente: playwright/chromium' });
    const fp = fingerprint(t), key = name;
    if (!ALL && !t.always && approved[key]?.fp === fp) return report({ cat: cat.id, kind: 'e2e', name, status: 'pulado', detail: `nada mudou desde a aprovação de ${approved[key].at}` });
    const r = await run('node', [join(ROOT, 'tests/e2e', t.s + '.cjs'), ROOT, '860', '400', ...(t.a ? [t.a] : [])], { name });
    const last = r.out.split('\n').filter((l) => /^erros:|externas:/.test(l)).pop() || '';
    const ok = r.code === 0 && /erros: (nenhum|0 \[\])/.test(last);
    const fps = (r.out.match(/FPS[^\n]*/g) || []).pop();
    if (ok) {
      approved[key] = { fp, at: new Date().toISOString().slice(0, 16).replace('T', ' ') };
      writeFileSync(STATE, JSON.stringify(approved, null, 1));
      return report({ cat: cat.id, kind: 'e2e', name, status: 'aprovado', ms: r.ms, detail: fps ? (JOBS > 1 ? `(${fps.slice(0, 60)} — em paralelo, não é medição)` : fps.slice(0, 70)) : '' });
    }
    delete approved[key]; writeFileSync(STATE, JSON.stringify(approved, null, 1));
    const logf = `${t.s}${t.a || ''}.log`; writeFileSync(join(OUT, logf), r.out);
    return report({ cat: cat.id, kind: 'e2e', name, status: 'falhou', ms: r.ms,
      detail: (r.timedOut ? `bloqueado: sem terminar em ${TIMEOUT}s` : last || `saiu com código ${r.code}`).slice(0, 120) + ` → out/${logf}` });
  });
}
clearInterval(monitor);

// ---------- relatório ----------
const S = ['aprovado', 'falhou', 'pulado', 'pendente'];
const lines = ['', `${C.b}Relatório da regressão${C.r} (${secs(Date.now() - t0)}, ${JOBS} em paralelo${ALL ? ', tudo forçado' : ''})`, '',
  '| Categoria | aprovados | falharam | pulados | pendentes |', '|---|---|---|---|---|'];
for (const cat of CATEGORIES) {
  const rs = results.filter((r) => r.cat === cat.id);
  if (!rs.length) continue;
  lines.push(`| ${cat.name} | ${S.map((s) => rs.filter((r) => r.status === s).length).join(' | ')} |`);
}
lines.push(`| **Total** | ${S.map((s) => results.filter((r) => r.status === s).length).join(' | ')} |`);
const fails = results.filter((r) => r.status === 'falhou');
if (fails.length) lines.push('', 'Falhas:', ...fails.map((r) => `- ${r.name}: ${r.detail}`));
const pend = results.filter((r) => r.status === 'pendente');
if (pend.length) lines.push('', 'Pendentes:', ...pend.map((r) => `- ${r.name}: ${r.detail}`));
const skipped = results.filter((r) => r.status === 'pulado');
if (skipped.length) lines.push('', `Pulados (${skipped.length}): ${skipped.map((r) => r.name).join(', ')} — sem mudança no que exercitam; \`npm run test:all -- --all\` força.`);
lines.push('', 'Navegador = Chromium headless com GPU por software (emulação). Não substitui teste no celular.');
log(lines.join('\n'));
writeFileSync(join(OUT, 'relatorio.md'), lines.join('\n').replace(/\x1b\[\d+m/g, ''));
process.exit(fails.length ? 1 : 0);
