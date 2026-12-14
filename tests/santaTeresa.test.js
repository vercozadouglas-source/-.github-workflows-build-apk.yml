import { test } from 'node:test';
import assert from 'node:assert/strict';
import { REGIONS } from '../src/world/regions.js';
import { ST_NAV } from '../src/world/regions/santaTeresaNav.js';
import { ST_NPCS, ALL_NPCS } from '../src/npc/index.js';
import { createState } from '../src/core/state.js';
import { setTimeRate } from '../src/core/clock.js';
import { createNpcSim, initNpcState } from '../src/npc/npcs.js';
import { createMissions } from '../src/missions/missions.js';
import { createEvents } from '../src/events/events.js';
import { addItem, count, discardItem } from '../src/inventory/inventory.js';
import { remember } from '../src/npc/relationship.js';
import { openConversation, choose } from '../src/npc/dialogue.js';
import { VARANDA } from '../src/missions/pochete.js';
import { slotAt } from '../src/npc/schedule.js';

// Colisores de uma região sem Three.js: os setores só chamam b.box / b.poi.
function collidersOf(def) {
  const out = [];
  const b = {
    box(mat, x0, y0, z0, x1, y1, z1, collide = true) {
      if (x1 < x0) [x0, x1] = [x1, x0];
      if (z1 < z0) [z0, z1] = [z1, z0];
      if (collide) out.push({ minX: x0, minY: y0, minZ: z0, maxX: x1, maxY: y1, maxZ: z1 });
    },
    poi() {},
  };
  for (const s of def.sectors) s.build(b);
  return out;
}

/** Anda em linha reta de a até b como um NPC (raio 0,25 m): sobe/desce degraus de até 0,4 m, para em parede. */
function blocked(cols, a, b) {
  const d = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(d / 0.2), r = 0.25;
  const topsAt = (x, z) => cols.filter((c) => x >= c.minX - r && x <= c.maxX + r && z >= c.minZ - r && z <= c.maxZ + r);
  let ground = Math.max(0, ...topsAt(a.x, a.z).filter((c) => c.maxY < 7.2).map((c) => c.maxY));
  for (let i = 1; i <= n; i++) {
    const x = a.x + (b.x - a.x) * i / n, z = a.z + (b.z - a.z) * i / n;
    if (Math.hypot(b.x - x, b.z - z) < 0.8) break;                 // chegada (banco, barraca)
    const here = topsAt(x, z);
    const floor = here.filter((c) => c.maxY <= ground + 0.4);
    const wall = here.find((c) => c.maxY > ground + 0.4 && c.minY < ground + 1.6);
    if (wall) return { x: +x.toFixed(2), z: +z.toFixed(2), wall };
    ground = floor.length ? Math.max(...floor.map((c) => c.maxY)) : ground;
  }
  return null;
}

test('Santa Teresa: todo lugar da agenda dos 3 NPCs existe no grafo e é alcançável de qualquer outro', () => {
  const spots = new Set();
  for (const p of ST_NPCS) {
    assert.equal(p.nav, ST_NAV, p.id);
    for (const s of p.agenda) for (const spot of s.spots || [s.spot]) spots.add(spot);
  }
  for (const s of spots) assert.ok(ST_NAV.NODES[s], `lugar ${s} não está no grafo`);
  const ids = Object.keys(ST_NAV.NODES);
  for (const a of ids) for (const b of ids) assert.ok(ST_NAV.findPath(a, b), `${a} → ${b} sem caminho`);
});

test('Santa Teresa: nenhuma ligação do grafo atravessa parede, bonde, barraca ou lixeira', () => {
  // (Lapa fica de fora: a chegada da Dona Cida na barraca raspa num poste fino do toldo, problema visual antigo registrado no RESUMO.)
  for (const [region, NAV] of [['santaTeresa', ST_NAV]]) {
  const cols = collidersOf(REGIONS[region]);
  for (const [a, b] of NAV.EDGES) {
    for (const [p, q] of [[a, b], [b, a]]) {
      const hit = blocked(cols, NAV.NODES[p], NAV.NODES[q]);
      assert.equal(hit, null, `${region}: ${p} → ${q} bate em ${JSON.stringify(hit)}`);
    }
  }
  }
});

test('Santa Teresa: andando perto do jogador, cada NPC chega a cada lugar da agenda antes de a agenda mandar para o próximo (2 dias)', () => {
  for (const rate of [1.5, 1]) {
    setTimeRate(rate);
    const s = createState(9);
    const sim = createNpcSim(ST_NPCS.filter((p) => !p.kind), s);   // os 3 personagens; os trechos dos figurantes têm teste próprio (tests/figurantes.test.js)
    const misses = [];
    for (let i = 0; i < 2 * 24 * 60 * 2 / rate; i++) {          // passos de 0,5 s real
      s.time += 0.5 * rate;
      for (const e of sim.list) {
        // A agenda manda para outro lugar e o NPC ainda não chegou no anterior: atrasado.
        const next = slotAt(e.profile.agenda, s.time).spot;
        if (next !== e.s.spot && e.path.length) misses.push(`${e.id}: ${e.s.spot} → ${next} às ${(s.time / 60 % 24).toFixed(2)}h`);
      }
      sim.update(0.5, { x: 20, z: 0 });                          // jogador no meio: largo, feira e ladeira andam de verdade
    }
    assert.deepEqual(misses, [], `ritmo ${rate}`);
  }
  setTimeRate(1.5);
});

function setup(seed = 11) {
  const s = createState(seed);
  initNpcState(s, ALL_NPCS);
  const missions = createMissions(s);
  const sim = createNpcSim(ST_NPCS, s);
  const talk = (id) => {
    const e = sim.byId[id];
    return { npc: { rel: s.npcs[id].rel, slot: { pose: 'em_pe', act: '' } }, profile: e.profile, state: s, now: s.time, hooks: missions.hooks };
  };
  return { s, missions, sim, talk };
}

test('Missão da pochete: só começa ao achar; caminho A (devolver à Neide) dá marmita e conta com você na feira', () => {
  const { s, missions, talk } = setup();
  assert.equal(missions.journal().length, 1, 'antes de achar, o diário só mostra a missão da Lapa');
  assert.equal(missions.objective('santaTeresa'), missions.objective('lapa'), 'sem a pochete, nenhum objetivo de Santa Teresa');
  addItem(s.inventory, 'pochete', 1);
  assert.match(missions.objective('santaTeresa'), /pochete/);
  assert.doesNotMatch(missions.objective('lapa'), /pochete/, 'na Lapa continua o objetivo da Lapa');
  assert.equal(discardItem(s, 'pochete').ok, false, 'não dá para jogar fora');
  const v = openConversation(talk('neide'));
  assert.ok(v.options.some((o) => o.id === 'm:pochete:neide'));
  const r = choose(talk('neide'), 'm:pochete:neide');
  assert.match(r.hud, /marmita/);
  assert.equal(count(s.inventory, 'pochete'), 0);
  assert.equal(count(s.inventory, 'marmita'), 1);
  assert.equal(s.missions.pochete.step, 'feita');
  assert.equal(s.world.permissoes.feira, true);
  assert.equal(missions.canSleep(VARANDA).ok, false, 'caminho A não libera a varanda');
});

test('Missão da pochete: caminho B (deixar com o Seu Tião) libera a varanda; a Neide agradece depois, uma vez', () => {
  const { s, missions, sim, talk } = setup(12);
  addItem(s.inventory, 'pochete', 1);
  missions.objective('santaTeresa');
  choose(talk('tiao'), 'm:pochete:tiao');
  assert.equal(s.missions.pochete.path, 'tiao');
  assert.equal(missions.canSleep(VARANDA).ok, true);
  const ev = createEvents(s, { profiles: Object.fromEntries(ALL_NPCS.map((p) => [p.id, p])),
    npcPos: (id) => { const e = sim.byId[id]; return e ? { x: e.s.x, z: e.s.z, hidden: false } : { x: 1e6, z: 1e6, hidden: true }; } });
  const neide = sim.byId.neide.s;
  s.time = 1440 + 9 * 60;
  const msgs = ev.update({ sector: 'feirinha', pos: { x: neide.x, z: neide.z } });
  assert.ok(msgs.some((m) => /pochete/.test(m.text)));
  s.time += 1;
  assert.ok(!ev.update({ sector: 'feirinha', pos: { x: neide.x, z: neide.z } }).some((m) => /pochete/.test(m.text)));
  // Dormir a primeira vez na varanda: epílogo e o Seu Tião vira vizinho
  // (à noite: a missão da Lapa não pode se apropriar da varanda)
  const noite = 1440 + 22 * 60;
  const epi = missions.afterSleep({ poiId: VARANDA, startedAt: noite, garoa: false });
  assert.match(epi.title, /varanda/);
  assert.notEqual(s.missions.noite?.step, 'feita', 'a missão da Lapa não termina na varanda');
  assert.equal(missions.afterSleep({ poiId: VARANDA, startedAt: noite, garoa: false }), null);
});

test('Varanda: sem a missão, o Seu Tião só libera quando vira amigo; ofensa depois tira a licença', () => {
  const { s, missions, talk } = setup(13);
  assert.equal(missions.canSleep(VARANDA).ok, false);
  const r1 = choose(talk('tiao'), 'm:pochete:varanda');
  assert.equal(s.world.permissoes[VARANDA], undefined, r1.line);
  for (let i = 0; i < 3; i++) remember(s.npcs.tiao.rel, ST_NPCS[0], 'ajudou', s.time);
  choose(talk('tiao'), 'm:pochete:varanda');
  assert.equal(missions.canSleep(VARANDA).ok, true);
  for (let i = 0; i < 4; i++) remember(s.npcs.tiao.rel, ST_NPCS[0], 'ofendeu', s.time);
  assert.equal(missions.canSleep(VARANDA).ok, false);
  assert.equal(s.world.permissoes[VARANDA], undefined);
});
