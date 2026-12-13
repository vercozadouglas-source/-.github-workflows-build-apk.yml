import { test } from 'node:test';
import { setTimeRate } from '../src/core/clock.js';
import assert from 'node:assert/strict';
import { createState } from '../src/core/state.js';
import { addItem, count } from '../src/inventory/inventory.js';
import { slotAt } from '../src/npc/schedule.js';
import { findPath, NODES } from '../src/world/navgraph.js';
import { createRelationship, remember, trustOf, band, recentMemory } from '../src/npc/relationship.js';
import { openConversation, choose } from '../src/npc/dialogue.js';
import { createNpcSim } from '../src/npc/npcs.js';
import { LAPA_NPCS } from '../src/npc/index.js';
import cida from '../src/npc/data/cida.js';
import jorge from '../src/npc/data/jorge.js';
import bia from '../src/npc/data/bia.js';

const at = (h, day = 1) => (day - 1) * 1440 + h * 60;
const ctxOf = (profile, state, now, slot) => ({ npc: { rel: state.npcs?.[profile.id]?.rel || (state._rel ||= {})[profile.id] || ((state._rel[profile.id] = createRelationship())), slot: slot || slotAt(profile.agenda, now) }, profile, state, now });

test('agenda: horários, virada da meia-noite e circulação', () => {
  assert.equal(slotAt(cida.agenda, at(7)).spot, 'barraca');
  assert.equal(slotAt(cida.agenda, at(23)).hidden, true);
  assert.equal(slotAt(cida.agenda, at(3)).spot, 'saidaO');
  assert.equal(slotAt(jorge.agenda, at(2)).pose, 'deitado');
  const a = slotAt(jorge.agenda, at(6)).spot, b = slotAt(jorge.agenda, at(6) + 50).spot;
  assert.notEqual(a, b, 'circula entre lugares');
});

test('grafo: todos os lugares das agendas são alcançáveis a partir da praça', () => {
  for (const p of LAPA_NPCS) for (const s of p.agenda) for (const spot of s.spots || [s.spot]) {
    assert.ok(NODES[spot], 'nó existe: ' + spot);
    assert.ok(findPath('pracaC', spot), 'caminho até ' + spot);
  }
  assert.deepEqual(findPath('ruaO', 'marq1'), ['ruaO', 'becoS', 'becoMeio', 'becoN', 'descanso', 'marq1']);
});

test('confiança: personalidade pesa, ofensa perde força com os dias, faixas', () => {
  const r = createRelationship();
  assert.equal(band(trustOf(r, jorge, 0)), 'desconfiado');
  remember(r, cida, 'ofendeu', at(8));
  const t0 = trustOf(r, cida, at(8));
  assert.equal(t0, 10 - 35, 'Dona Cida não tolera grosseria (x1,4)');
  assert.ok(trustOf(r, cida, at(8, 3)) > t0, 'ofensa perde peso depois de 2 dias');
  assert.equal(recentMemory(r, at(9)), 'ofensa');
  assert.equal(recentMemory(r, at(9, 4)), null, 'depois de 2 dias não comenta mais');
});

test('Jorge desconfiado não negocia; depois de ajudado, negocia e lembra', () => {
  const s = createState(); s.npcs = { jorge: { rel: createRelationship() } };
  const c = ctxOf(jorge, s, at(13));
  assert.match(choose(c, 'negociar').line, /não faço negócio/);
  addItem(s.inventory, 'lata_feijao');
  choose(c, 'dar:lata_feijao');
  assert.equal(band(trustOf(s.npcs.jorge.rel, jorge, at(13))), 'neutro');
  const v = choose(c, 'negociar');
  assert.ok(v.options.some((o) => o.id === 'trocar:0'));
  const next = openConversation(ctxOf(jorge, s, at(14)));
  assert.match(next.line, /rango|lembram/);
});

test('ofender: conversa acaba e no dia seguinte o NPC lembra', () => {
  const s = createState(); s.npcs = { bia: { rel: createRelationship() } };
  const r = choose(ctxOf(bia, s, at(9)), 'grosso');
  assert.equal(r.end, true);
  const v = openConversation(ctxOf(bia, s, at(9, 2)));
  assert.match(v.line, /me tratou mal/);
});

test('Bia pede água à tarde; dar água ajuda muito e ela devolve a garrafa', () => {
  const s = createState(); s.npcs = { bia: { rel: createRelationship() } };
  const c = ctxOf(bia, s, at(13));
  const v = openConversation(c);
  assert.match(v.line, /água/);
  assert.ok(v.options.find((o) => o.id === 'darAgua').disabled, 'sem água: opção desabilitada');
  addItem(s.inventory, 'garrafa_agua');
  choose(c, 'darAgua');
  assert.equal(count(s.inventory, 'garrafa_vazia'), 1);
  assert.equal(band(trustOf(s.npcs.bia.rel, bia, at(13))), 'neutro');
  assert.ok(!openConversation(ctxOf(bia, s, at(14))).options.some((o) => o.id === 'darAgua'), 'só uma vez por dia');
});

test('Bia divide água quando o jogador está com muita sede', () => {
  const s = createState(); s.needs.sede = 10; s.npcs = { bia: { rel: createRelationship() } };
  const c = ctxOf(bia, s, at(9));
  assert.ok(openConversation(c).options.some((o) => o.id === 'aceitarAgua'));
  choose(c, 'aceitarAgua');
  assert.equal(s.needs.sede, 40);
});

test('Dona Cida: troca 2 garrafas por pão; amiga dá pão e café de manhã', () => {
  const s = createState(); s.npcs = { cida: { rel: createRelationship() } };
  addItem(s.inventory, 'garrafa_vazia', 2);
  const c = ctxOf(cida, s, at(8));
  const r = choose(c, 'trocar:0');
  assert.equal(count(s.inventory, 'pao'), 1);
  assert.match(r.hud, /Trocou 2 garrafas PET vazias por 1 pão/);
  for (let i = 0; i < 4; i++) remember(s.npcs.cida.rel, cida, 'ajudou', at(8));
  const p = choose(c, 'pedir');
  assert.match(p.hud, /pão.*café/);
  assert.match(choose(c, 'pedir').line, /já te dei/);
});

test('dormindo: acordar pesa contra; deixar dormir encerra', () => {
  const s = createState(); s.npcs = { jorge: { rel: createRelationship() } };
  const c = ctxOf(jorge, s, at(23));
  const v = openConversation(c);
  assert.deepEqual(v.options.map((o) => o.id), ['deixar', 'acordar']);
  assert.equal(choose(c, 'deixar').end, true);
  choose(c, 'acordar');
  assert.ok(trustOf(s.npcs.jorge.rel, jorge, at(23)) < -20);
  assert.notDeepEqual(openConversation(c).options.map((o) => o.id), ['deixar', 'acordar'], 'acordado conversa');
});

test('simulação: longe vai direto ao lugar; perto anda pelo caminho; colisor acompanha', () => {
  const s = createState();
  s.time = at(7);
  const sim = createNpcSim(LAPA_NPCS, s);
  const far = { x: 300, z: 300 };
  sim.update(0.1, far);
  const c = sim.byId.cida;
  assert.deepEqual([c.s.x, c.s.z], [NODES.barraca.x, NODES.barraca.z]);
  s.time = at(12.1);
  sim.update(0.1, far);
  assert.equal(c.s.spot, slotAt(cida.agenda, s.time).spot);
  assert.deepEqual([c.s.x, c.s.z], [NODES[c.s.spot].x, NODES[c.s.spot].z], 'teleporta quando longe');
  s.time = at(19);
  const near = { x: c.s.x, z: c.s.z + 3 };
  sim.update(0.1, near);
  assert.ok(c.moving, 'perto: anda');
  assert.ok(c.box.maxY > 0, 'colisor ativo');
  for (let i = 0; i < 2000; i++) sim.update(0.1, { x: c.s.x, z: c.s.z + 3 });
  assert.equal(c.hidden, true, 'chegou na saída e foi para casa');
});

test('ritmo: NPC perto do jogador leva os mesmos minutos de JOGO para cruzar a rua nos dois ritmos', () => {
  const travel = (rate) => {
    setTimeRate(rate);
    const s = createState(1); s.time = at(12, 1);              // Dona Cida começa a ronda na rua
    const sim = createNpcSim(LAPA_NPCS, s);
    const c = sim.byId.cida;
    Object.assign(c.s, { x: NODES.ruaC.x, z: NODES.ruaC.z, spot: 'ruaC' });
    s.time = at(12, 1) + 45 * 2;                               // hora de ir para ruaO
    let mins = 0;
    for (let i = 0; i < 5000; i++) {
      sim.update(0.05, { x: c.s.x, z: c.s.z + 3 });
      if (!c.path.length && Math.hypot(c.s.x - NODES.ruaO.x, c.s.z - NODES.ruaO.z) < 0.01) break;
      s.time += 0.05 * rate; mins += 0.05 * rate;
    }
    return mins;
  };
  const a = travel(1), b = travel(1.5);
  setTimeRate(1.5);
  assert.ok(a > 20 && a < 45, 'chega antes da próxima troca de lugar: ' + a.toFixed(1));
  assert.ok(Math.abs(a - b) < 0.5, `minutos de jogo: ${a.toFixed(1)} × ${b.toFixed(1)}`);
});

test('continuar um save salvo no meio da rota: o NPC retoma o caminho até o destino (não fica parado no meio)', () => {
  const s = createState();
  s.time = at(21);                                   // hora de ir dormir: Jorge vai para a cama
  const sim = createNpcSim(LAPA_NPCS, s);
  const j = sim.byId.jorge, dest = slotAt(jorge.agenda, s.time).spot;
  // Como num save feito no meio da rota: destino já gravado, posição ainda longe dele
  Object.assign(j.s, { spot: dest, x: -3.4, z: 14 });
  const far = Math.hypot(NODES[dest].x - j.s.x, NODES[dest].z - j.s.z);
  assert.ok(far > 20, 'cenário: longe do destino');
  sim.rebind();
  assert.ok(sim.byId.jorge.path.length > 0, 'rebind recalcula o caminho');
  const player = { x: j.s.x, z: j.s.z + 3 };
  for (let i = 0; i < 6000; i++) sim.update(0.1, player.x === j.s.x ? player : { x: j.s.x, z: j.s.z + 3 });
  assert.ok(Math.hypot(NODES[dest].x - j.s.x, NODES[dest].z - j.s.z) < 0.5, 'chegou ao destino');
});

test('continuar um save com o NPC já no lugar: rebind não inventa caminho', () => {
  const s = createState();
  s.time = at(7);
  const sim = createNpcSim(LAPA_NPCS, s);
  sim.rebind();
  for (const e of sim.list) assert.equal(e.path.length, 0, e.id);
});
