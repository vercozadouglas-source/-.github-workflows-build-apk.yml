import './helpers/useThree.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { REGIONS } from '../src/world/regions.js';
import { NODES, findPath, LAPA_NAV } from '../src/world/navgraph.js';
import { createState } from '../src/core/state.js';
import { createNpcSim, initNpcState } from '../src/npc/npcs.js';
import { LAPA_NPCS, ST_NPCS, ALL_NPCS } from '../src/npc/index.js';
import { slotAt } from '../src/npc/schedule.js';
import { openFigurante, chooseFigurante, balaoFigurante } from '../src/npc/figurante.js';
import { openConversation } from '../src/npc/dialogue.js';
import { remember } from '../src/npc/relationship.js';
import { lookOf } from '../src/npc/view/looks.js';
import { FIG, setFigLimits } from '../src/npc/view/figLimits.js';
const { PRESETS } = await import('../src/settings/quality.js');   // importa o Three: depois do helper

// 11.6 P2: figurantes (piloto: o catador da Lapa). Mesma agenda, memória e save dos personagens; conversa curta; limite de desenho.
const at = (h, day = 1) => (day - 1) * 1440 + h * 60;
const catador = LAPA_NPCS.find((p) => p.id === 'catador');
const figurantes = ALL_NPCS.filter((p) => p.kind === 'figurante');
const mk = (h, extra = {}) => {
  const s = createState(7); s.time = at(h); initNpcState(s, ALL_NPCS);
  return { npc: { rel: s.npcs.catador.rel, slot: slotAt(catador.agenda, s.time) }, profile: catador, state: s, now: s.time, ...extra };
};

test('11.6 P2: o catador é figurante da Lapa, corpo leve, sem retrato, e suas paradas existem no grafo', () => {
  assert.ok(catador && catador.kind === 'figurante');
  assert.equal(lookOf(catador).detail, 'leve');
  assert.equal(lookOf(catador).rig, 'procedural');
  assert.ok(!catador.portrait);
  for (const s of catador.agenda) for (const spot of s.spots || [s.spot]) assert.ok(NODES[spot] && findPath('pracaC', spot), 'nó: ' + spot);
  assert.ok(!ST_NPCS.includes(catador));
});

test('11.6 P2: figurante não ocupa nem bloqueia lugar de interesse (paradas a ≥ 1,5 m de qualquer POI)', () => {
  for (const def of Object.values(REGIONS)) for (const p of def.npcs || []) if (p.kind === 'figurante') {
    const nav = p.nav || { NODES };
    for (const s of p.agenda) for (const spot of s.spots || [s.spot]) {
      const n = nav.NODES[spot];
      if (s.hidden) continue;
      for (const poi of def.pois) assert.ok(Math.hypot(poi.x - n.x, poi.z - n.z) >= 1.5, `${p.id}/${spot} fica a ${Math.hypot(poi.x - n.x, poi.z - n.z).toFixed(2)} m de ${poi.id}`);
    }
  }
});

test('11.6 P3/P4: densidade por horário: a rua nunca fica vazia de dia nem passa de 10 pessoas à vista; o catador some em casa à noite', () => {
  const gente = (def) => (def.npcs || []).filter((p) => p.kind === 'figurante');
  for (const def of Object.values(REGIONS)) {
    for (let h = 0; h < 24; h += 0.5) {
      const visiveis = gente(def).filter((p) => !slotAt(p.agenda, at(h)).hidden).length;
      assert.ok(visiveis <= 10, `${def.id} às ${h}h: ${visiveis}`);
    }
  }
  const vis = (id, h) => gente(REGIONS[id]).filter((p) => !slotAt(p.agenda, at(h)).hidden).length;
  for (const h of [8, 10, 12, 14, 16, 18]) { assert.ok(vis('lapa', h) >= 4, `Lapa às ${h}h: ${vis('lapa', h)}`); }
  for (const h of [9, 11, 12.5, 17, 18]) assert.ok(vis('santaTeresa', h) >= 3, `Santa Teresa às ${h}h: ${vis('santaTeresa', h)}`);
  assert.ok(vis('lapa', 3) >= 2 && vis('lapa', 3) <= 4, 'de madrugada, pouca gente (os que dormem na rua)');
  assert.equal(slotAt(catador.agenda, at(23)).hidden, true);
  assert.equal(slotAt(catador.agenda, at(9)).hidden, true, 'de manhã a rua é do Jorge');
  assert.ok(!slotAt(catador.agenda, at(14)).hidden);
});

test('11.6 P3/P4: trechos de rota cabem no tempo da agenda (1,15 m por minuto de jogo; animal 1,25×) e travessias cabem na janela', () => {
  for (const def of Object.values(REGIONS)) for (const p of (def.npcs || []).filter((q) => q.kind)) {
    const nav = p.nav || LAPA_NAV, sp = 1.15 * (p.speed || 1);
    const len = (a, b) => { const path = nav.findPath(a, b); assert.ok(path, `${p.id}: sem caminho ${a}→${b}`); let d = 0; for (let i = 1; i < path.length; i++) d += Math.hypot(nav.NODES[path[i]].x - nav.NODES[path[i - 1]].x, nav.NODES[path[i]].z - nav.NODES[path[i - 1]].z); return d; };
    p.agenda.forEach((s, i) => {
      const prev = p.agenda[(i + p.agenda.length - 1) % p.agenda.length], from0 = prev.spots ? prev.spots[prev.spots.length - 1] : prev.spot;
      for (const sp0 of [s.spot, ...(s.spots || [])].filter(Boolean)) assert.ok(nav.NODES[sp0], `${p.id}: nó ${sp0}`);
      if (s.spots) {
        const seq = [from0, ...s.spots, s.spots[0]]; let worst = 0;
        for (let k = 1; k < seq.length; k++) worst = Math.max(worst, len(seq[k - 1], seq[k]));
        for (const x of s.spots) worst = Math.max(worst, len(from0, x));
        assert.ok(worst / sp <= (s.every || 40), `${p.id} ${s.from}-${s.to}h: trecho de ${worst.toFixed(0)} m pede ≥ ${Math.ceil(worst / sp)} min, tem ${s.every}`);
      } else if (!s.hidden && prev.hidden && s.spot !== from0) {
        const need = len(from0, s.spot) / sp;
        assert.ok((s.to - s.from) * 60 >= need, `${p.id} ${s.from}-${s.to}h: travessia de ${Math.ceil(need)} min não cabe`);
      }
    });
    // quem some termina o dia onde começa (nada de andar escondido... nem visível à meia-noite)
    const first = p.agenda[0], last = p.agenda[p.agenda.length - 1];
    if (first.hidden && last.hidden && first.from === 0 && last.to === 24) assert.equal(last.spot, first.spot, `${p.id}: o dia não fecha (${last.spot} → ${first.spot})`);
  }
});

test('11.6 P2: o catador anda pela rua de tarde (simulação normal, sem sistema à parte)', () => {
  const s = createState(3); s.time = at(13.5); initNpcState(s, LAPA_NPCS);
  const sim = createNpcSim(LAPA_NPCS, s), e = sim.byId.catador;
  const start = { x: e.s.x, z: e.s.z };
  for (let i = 0; i < 1800; i++) { s.time += 0.05; sim.update(0.1, { x: e.s.x + 3, z: e.s.z }); }   // jogador junto: anda de verdade
  assert.ok(Math.hypot(e.s.x - start.x, e.s.z - start.z) > 5, 'saiu do lugar');
  assert.equal(e.hidden, false);
});

test('11.6 P2: conversa curta: até 4 opções, sem pedir/oferecer/negociar/comprar/missão, sem retrato', () => {
  const v = openFigurante(mk(15));
  const ids = v.options.map((o) => o.id);
  assert.deepEqual(ids, ['cumprimentar', 'perguntar', 'grosso', 'tchau']);
  assert.ok(v.line.length > 5 && v.note.includes('catando'));
  for (const bad of ['pedir', 'oferecer', 'negociar', 'comprar']) assert.ok(!ids.includes(bad));
  // o personagem completo continua com o menu completo
  const full = openConversation({ ...mk(15), profile: ALL_NPCS.find((p) => p.id === 'jorge'), npc: { rel: mk(15).state.npcs.jorge.rel, slot: { pose: 'em_pe' } } });
  assert.ok(full.options.length > v.options.length);
});

test('11.6 P2: a fala muda com a hora, a chuva, o estado do jogador e a memória', () => {
  const tarde = openFigurante(mk(15)).line, fim = openFigurante(mk(17.5)).line;
  assert.ok(tarde.includes('fraca de lata') && fim.includes('ferro-velho'), 'por horário');
  const chuva = openFigurante(mk(15, { raining: true })).line;
  assert.ok(chuva.includes('chuva') && !chuva.includes('fraca de lata'), 'com chuva');
  const c = mk(15); c.state.needs.sede = 10;
  assert.ok(/bebedouro/i.test(openFigurante(c).line), 'jogador com sede');
  // ofensa lembrada
  const o = mk(15), r = chooseFigurante(o, 'grosso');
  assert.equal(r.end, true); assert.ok(r.line);
  assert.ok(o.npc.rel.memory.some((m) => m.type === 'ofendeu'));
  assert.ok(openFigurante(o).line.includes('Ontem você falou comigo'), 'lembra da ofensa');
  // ajuda lembrada
  const a = mk(15); remember(a.npc.rel, catador, 'ajudou', a.now);
  assert.ok(openFigurante(a).line.includes('Lembro de você'), 'lembra da ajuda');
});

test('11.6 P2: cumprimentar vale uma vez por dia (memória), perguntar dá dica, tchau encerra', () => {
  const c = mk(15);
  const r1 = chooseFigurante(c, 'cumprimentar');
  assert.ok(!r1.options.some((o) => o.id === 'cumprimentar'), 'some depois de usar hoje');
  assert.equal(c.npc.rel.memory.filter((m) => m.type === 'cumprimentou').length, 1);
  chooseFigurante(c, 'cumprimentar');
  assert.equal(c.npc.rel.memory.filter((m) => m.type === 'cumprimentou').length, 1, 'não acumula confiança no mesmo dia');
  assert.ok(chooseFigurante(c, 'perguntar').line.length > 10);
  assert.equal(chooseFigurante(c, 'tchau').end, true);
});

test('11.6 P2: save antigo (sem o catador) continua válido: o estado dele nasce da agenda', () => {
  const s = createState(1); s.npcs = { cida: s.npcs?.cida };
  delete s.npcs.cida; s.npcs = {};
  initNpcState(s, ALL_NPCS);
  assert.ok(s.npcs.catador && s.npcs.catador.rel && Number.isFinite(s.npcs.catador.x));
  const copy = JSON.parse(JSON.stringify(s));
  initNpcState(copy, ALL_NPCS);
  assert.deepEqual(copy.npcs.catador, s.npcs.catador, 'recarregar não muda');
});

test('11.6 P2: limites de desenho por qualidade: mais qualidade, mais gente, mais animais e mais longe', () => {
  const [b, m, a] = ['baixo', 'medio', 'alto'].map((k) => PRESETS[k]);
  assert.ok(b.figMax < m.figMax && m.figMax < a.figMax && b.figDist < m.figDist && m.figDist < a.figDist && b.figAnimals < m.figAnimals && m.figAnimals < a.figAnimals);
  setFigLimits(b.figDist, b.figMax, b.figAnimals);
  assert.deepEqual({ ...FIG }, { dist: 25, max: 4, animalMax: 2 });
  setFigLimits(m.figDist, m.figMax, m.figAnimals);
  assert.deepEqual({ ...FIG }, { dist: 35, max: 8, animalMax: 3 });
});

test('11.6 P2: todo figurante falante tem as falas que a conversa curta usa', () => {
  for (const p of figurantes.filter((q) => q.talk !== 'balao')) {
    const L = p.lines;
    for (const k of ['greet', 'respCumprimento', 'ofendido']) for (const b of ['amigo', 'neutro', 'desconfiado']) assert.ok(L[k][b]?.length, `${p.id}.${k}.${b}`);
    for (const k of ['dicas', 'tchau', 'lembraOfensa', 'lembraAjuda']) assert.ok(L[k]?.length, `${p.id}.${k}`);
    assert.ok(p.agenda.length && p.name && p.gender);
  }
});

test('11.6 P3: transeunte: uma fala, sem painel, sem memória; chuva e hora mudam a fala; animal não é alvo de conversa', () => {
  const passantes = ALL_NPCS.filter((p) => p.talk === 'balao');
  assert.ok(passantes.length >= 8, 'transeuntes: ' + passantes.length);
  for (const p of passantes) {
    assert.ok(p.lines.balao.length >= 1 && p.name && p.gender && p.agenda.length, p.id);
    const s = createState(5); s.time = at(11); initNpcState(s, ALL_NPCS);
    const ctx = { npc: { rel: s.npcs[p.id].rel, slot: slotAt(p.agenda, s.time) }, profile: p, state: s, now: s.time };
    const fala = balaoFigurante(ctx);
    assert.ok(typeof fala === 'string' && fala.length > 5, p.id);
    assert.deepEqual(s.npcs[p.id].rel.memory, [], 'não grava memória');
  }
  const t = ALL_NPCS.find((p) => p.id === 'sacola'), s2 = createState(5); s2.time = at(12); initNpcState(s2, ALL_NPCS);
  const ctx = (r) => ({ npc: { rel: s2.npcs.sacola.rel, slot: slotAt(t.agenda, s2.time) }, profile: t, state: s2, now: s2.time, raining: r });
  assert.ok(balaoFigurante(ctx(true)).includes('guarda-chuva'), 'com chuva a fala é a da chuva');
  // animal não aparece para "Conversar"
  const st = createState(2); st.time = at(7); initNpcState(st, LAPA_NPCS);
  const sim = createNpcSim(LAPA_NPCS, st);
  const cao = sim.byId.pipoca; cao.s.x = 5; cao.s.z = 5; cao.hidden = false;
  assert.equal(sim.findNpc({ x: 5.5, z: 5.5 }, Math.PI * 0.75)?.npc.id === 'pipoca', false);
  sim.update(0.1, { x: 5, z: 5 });
  assert.ok(cao.box.minY < -90, 'animal não bloqueia o caminho do jogador');
});

test('11.6 P3/P4: elenco: Lapa e Santa Teresa com gente de vários papéis, animais, aparências e ids únicos', () => {
  const ids = ALL_NPCS.map((p) => p.id);
  assert.equal(new Set(ids).size, ids.length, 'ids repetidos');
  const lapa = LAPA_NPCS.filter((p) => p.kind), st = ST_NPCS.filter((p) => p.kind);
  assert.ok(lapa.filter((p) => p.kind === 'figurante').length >= 10 && st.filter((p) => p.kind === 'figurante').length >= 6);
  assert.ok(lapa.filter((p) => p.kind === 'animal').length >= 2 && st.filter((p) => p.kind === 'animal').length >= 2);
  assert.ok(lapa.some((p) => p.id === 'tonico') && lapa.some((p) => p.id === 'rosangela'), 'pessoas em situação de rua entre os falantes, com nome e rotina');
  // aparências: ninguém repete a mesma combinação de camisa, calça e cabelo
  const combo = (p) => [p.look.top, p.look.legs, p.look.hair, p.look.skin, p.look.hairStyle, p.look.hat].join('/');
  const gente = ALL_NPCS.filter((p) => p.look.rig === 'procedural');
  assert.equal(new Set(gente.map(combo)).size, gente.length, 'aparência repetida');
});
