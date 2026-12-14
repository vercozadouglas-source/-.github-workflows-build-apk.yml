import './helpers/useThree.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { REGIONS } from '../src/world/regions.js';
import { NODES, findPath } from '../src/world/navgraph.js';
import { createState } from '../src/core/state.js';
import { createNpcSim, initNpcState } from '../src/npc/npcs.js';
import { LAPA_NPCS, ST_NPCS, ALL_NPCS } from '../src/npc/index.js';
import { slotAt } from '../src/npc/schedule.js';
import { openFigurante, chooseFigurante } from '../src/npc/figurante.js';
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

test('11.6 P2: densidade por horário: nunca mais que 5 figurantes à vista numa região, e o catador some em casa à noite', () => {
  for (const def of Object.values(REGIONS)) {
    const figs = (def.npcs || []).filter((p) => p.kind === 'figurante');
    for (let h = 0; h < 24; h += 0.5) {
      const visiveis = figs.filter((p) => !slotAt(p.agenda, at(h)).hidden).length;
      assert.ok(visiveis <= 5, `${def.id} às ${h}h: ${visiveis}`);
    }
  }
  assert.equal(slotAt(catador.agenda, at(23)).hidden, true);
  assert.equal(slotAt(catador.agenda, at(9)).hidden, true, 'de manhã a rua é do Jorge');
  assert.ok(!slotAt(catador.agenda, at(14)).hidden);
});

test('11.6 P2: o catador anda pela rua de tarde (simulação normal, sem sistema à parte)', () => {
  const s = createState(3); s.time = at(13.5); initNpcState(s, LAPA_NPCS);
  const sim = createNpcSim(LAPA_NPCS, s), e = sim.byId.catador;
  const start = { x: e.s.x, z: e.s.z };
  for (let i = 0; i < 600; i++) { s.time += 0.05; sim.update(0.1, { x: e.s.x + 3, z: e.s.z }); }   // jogador junto: anda de verdade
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

test('11.6 P2: limites de desenho por qualidade: mais qualidade, mais figurantes e mais longe', () => {
  const [b, m, a] = ['baixo', 'medio', 'alto'].map((k) => PRESETS[k]);
  assert.ok(b.figMax < m.figMax && m.figMax <= a.figMax && b.figDist < m.figDist && m.figDist < a.figDist);
  setFigLimits(b.figDist, b.figMax);
  assert.equal(FIG.dist, 25); assert.equal(FIG.max, 3);
  setFigLimits(m.figDist, m.figMax);
});

test('11.6 P2: todo figurante tem as falas que a conversa curta usa', () => {
  for (const p of figurantes) {
    const L = p.lines;
    for (const k of ['greet', 'respCumprimento', 'ofendido']) for (const b of ['amigo', 'neutro', 'desconfiado']) assert.ok(L[k][b]?.length, `${p.id}.${k}.${b}`);
    for (const k of ['dicas', 'tchau', 'lembraOfensa', 'lembraAjuda']) assert.ok(L[k]?.length, `${p.id}.${k}`);
    assert.ok(p.agenda.length && p.name && p.gender);
  }
});
