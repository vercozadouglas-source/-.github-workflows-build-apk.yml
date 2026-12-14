import { test } from 'node:test';
import assert from 'node:assert/strict';
import { REGIONS, DEFAULT_REGION, regionDef } from '../src/world/regions.js';
import { createState } from '../src/core/state.js';
import { travel } from '../src/core/survival.js';
import { tickNeeds } from '../src/needs/needs.js';
import { createNpcSim } from '../src/npc/npcs.js';
import { LAPA_NPCS } from '../src/npc/index.js';
import { slotAt } from '../src/npc/schedule.js';
import { NODES } from '../src/world/navgraph.js';
import { makeSave, validate } from '../src/save/save.js';

const inSector = (def, p) => def.sectors.some(({ area: [x0, z0, x1, z1] }) => p.x >= x0 && p.x <= x1 && p.z >= z0 && p.z <= z1);
const portals = (def) => def.pois.filter((p) => p.type === 'portal');

test('regiões: registro tem Lapa (padrão), Santa Teresa e Méier; id desconhecido cai na Lapa', () => {
  assert.equal(DEFAULT_REGION, 'lapa');
  assert.ok(REGIONS.lapa && REGIONS.santaTeresa && REGIONS.meier);
  assert.equal(regionDef('nao-existe').id, 'lapa');
  for (const [id, def] of Object.entries(REGIONS)) {
    assert.equal(def.id, id);
    assert.ok(def.name && def.sectors.length && def.spawn && def.wake, id);
    assert.ok(inSector(def, def.spawn), `${id}: ponto inicial fora dos setores`);
    assert.ok(inSector(def, def.wake), `${id}: ponto de acordar fora dos setores`);
  }
});

test('regiões: todo portal leva a uma região que existe, a um ponto dentro dela, e tem caminho de volta', () => {
  for (const def of Object.values(REGIONS)) {
    for (const p of portals(def)) {
      const to = REGIONS[p.to];
      assert.ok(to, `${p.id}: destino ${p.to} não existe`);
      assert.ok(inSector(to, p.spot), `${p.id}: chegada fora dos setores de ${p.to}`);
      assert.ok(inSector(def, p), `${p.id}: portal fora dos setores de ${def.id}`);
      assert.ok(p.label && p.minutes > 0, p.id);
      assert.ok(portals(to).some((q) => q.to === def.id), `${p.to} não tem volta para ${def.id}`);
    }
  }
});

test('regiões: ids de itens e pontos de interesse não se repetem entre regiões (o estado é um só)', () => {
  const seen = new Set();
  for (const def of Object.values(REGIONS)) {
    for (const x of [...def.pois, ...(def.pickups || [])]) {
      assert.ok(!seen.has(x.id), `id repetido: ${x.id}`);
      seen.add(x.id);
    }
  }
});

test('viagem: o tempo passa e as necessidades caem como 40 min sentado', () => {
  const a = createState(1), b = createState(1);
  travel(a, 40);
  assert.equal(a.time, b.time + 40);
  tickNeeds(b, 15 / 60, { resting: 'sentado' }); tickNeeds(b, 15 / 60, { resting: 'sentado' }); tickNeeds(b, 10 / 60, { resting: 'sentado' });
  for (const k of ['sede', 'fome', 'energia', 'saude']) assert.ok(Math.abs(a.needs[k] - b.needs[k]) < 1e-9, k);
  assert.ok(a.needs.fome < createState(1).needs.fome);
});

test('viagem: na volta, cada NPC já está no lugar que a agenda manda (settle)', () => {
  const s = createState(2);
  const sim = createNpcSim(LAPA_NPCS, s);
  s.time += 9 * 60 + 17;                                   // tempo fora da região
  sim.settle();
  for (const e of sim.list) {
    const spot = slotAt(e.profile.agenda, s.time).spot;
    assert.equal(e.s.spot, spot);
    assert.equal(e.s.x, NODES[spot].x); assert.equal(e.s.z, NODES[spot].z);
    assert.equal(e.path.length, 0);
  }
});

test('save: guarda a região; saves antigos (sem região) continuam válidos; região inválida é recusada', () => {
  const s = createState(3);
  assert.equal(s.region, 'lapa');
  s.region = 'meier';
  const data = makeSave(s, { x: 1, y: 0.15, z: 5, yaw: 0 }, 'Rua do Méier');
  assert.equal(validate(data), null);
  assert.equal(JSON.parse(JSON.stringify(data)).state.region, 'meier');
  const old = makeSave(createState(4), { x: 0, y: 0.15, z: 2, yaw: 0 });
  delete old.state.region;
  assert.equal(validate(old), null);
  data.state.region = 7;
  assert.equal(validate(data), 'região inválida');
});

test('viagem a pé (subir para Santa Teresa) cansa; de ônibus, sentado, descansa um pouco', () => {
  const pe = createState(5), bus = createState(5);
  travel(pe, 15, 'a_pe'); travel(bus, 15);
  assert.equal(pe.time, bus.time);
  assert.ok(pe.needs.energia < createState(5).needs.energia, 'a pé gasta energia');
  assert.ok(bus.needs.energia >= createState(5).needs.energia, 'sentado não gasta');
  assert.equal(pe.needs.fome, bus.needs.fome);
});

test('Santa Teresa: chega-se pela escadaria da Lapa, tem água, mirante e itens (comida é minoria)', () => {
  const st = REGIONS.santaTeresa;
  assert.ok(portals(REGIONS.lapa).some((p) => p.to === 'santaTeresa' && p.mode === 'a_pe' && p.sector === 'escadaria'));
  assert.ok(st.pois.some((p) => p.type === 'agua'));
  assert.ok(st.pois.some((p) => p.type === 'vista'));
  const food = st.pickups.filter((p) => ['manga', 'pao', 'lata_feijao', 'marmita'].includes(p.item)).length;
  assert.ok(st.pickups.length >= 5 && food * 2 < st.pickups.length);
  assert.deepEqual(st.sectors.map((s) => s.id).sort(), ['escadinha', 'feirinha', 'ladeira', 'largo', 'mirante']);
});
