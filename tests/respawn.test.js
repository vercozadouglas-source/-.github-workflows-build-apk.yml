import { test } from 'node:test';
import assert from 'node:assert/strict';
import { REGIONS } from '../src/world/regions.js';
import { createState } from '../src/core/state.js';
import { createInteractables, perform } from '../src/interaction/interaction.js';
import { makeSave, validate } from '../src/save/save.js';
import { RESPAWN, spotsOf, spotOf, inWindow, nextOpen, respawnAt, perDay, markTaken, respawnTick } from '../src/world/respawn.js';

// 11.10: reaparecimento por zona. Janela de horário, cota do dia por zona, lugares alternativos, não brota na frente nem na chuva.

const H = 60, DAY = 1440;
const find = (rid, id) => REGIONS[rid].pickups.find((p) => p.id === id);

function recordBoxes(def) {
  const boxes = [];
  const b = {
    box(mat, x0, y0, z0, x1, y1, z1, collide = true) {
      if (x1 < x0) [x0, x1] = [x1, x0];
      if (z1 < z0) [z0, z1] = [z1, z0];
      boxes.push({ mat, x0, y0, z0, x1, y1, z1, collide });
    },
    cover() {}, light() {}, poi() {},
  };
  for (const s of def.sectors) s.build(b);
  return boxes;
}

test('11.10: janela de horário: fora dela, espera a próxima abertura (também quando ela passa da meia-noite)', () => {
  const p = { window: [14.5, 24], respawnH: 3 };
  assert.ok(!inWindow(p, 10 * H) && inWindow(p, 15 * H) && inWindow(p, 23.9 * H));
  assert.equal(nextOpen(p, 10 * H), 14.5 * H);
  assert.equal(nextOpen(p, 15 * H), 15 * H);
  assert.equal(respawnAt(p, 22 * H), DAY + 14.5 * H, 'pego às 22h: volta só depois da feira do dia seguinte');
  const n = { window: [22, 4], respawnH: 1 };
  assert.ok(inWindow(n, 23 * H) && inWindow(n, 2 * H) && !inWindow(n, 12 * H));
  assert.equal(nextOpen(n, 12 * H), 22 * H);
  assert.equal(perDay({ respawnH: 6 }), 4);
  assert.equal(perDay({ respawnH: 9999 }), 0, 'item de evento não conta');
  assert.ok(Math.abs(perDay(find('santaTeresa', 'st-papelao-1')) - 4) < 0.01, 'papelão da feira: 4 por noite');
  assert.ok(Math.abs(perDay(find('lapa', 'garrafa-1')) - 3) < 0.01, 'garrafa da praça: 3 de manhã');
});

test('11.10: toda região tem zona e cota; a cota cobre o que os itens da zona dão por dia', () => {
  for (const def of Object.values(REGIONS)) {
    for (const p of def.pickups) {
      assert.ok(p.zone && !p.zone.endsWith(':?'), `${p.id} sem zona`);
      if (p.respawnH < 1000) assert.ok(p.quota >= def.quota[p.zone][p.cat] - 1e-9, `${p.id}: cota ${p.quota}`);
    }
  }
});

test('11.10: cota do dia cheia: o próximo da zona só volta amanhã cedo; no dia seguinte, a conta zera', () => {
  const p = find('lapa', 'garrafa-2');
  const zone = REGIONS.lapa.pickups.filter((q) => q.zone === p.zone && q.cat === p.cat);
  const s = createState(3);
  s.time = 10 * H;
  for (let i = 0; i < p.quota - 1; i++) markTaken(s, zone[i % zone.length]);
  markTaken(s, p);
  assert.equal(s.world.zonas[p.zone][p.cat], p.quota);
  assert.ok(s.world.pickups[p.id] >= DAY + RESPAWN.nextMorning * H, 'cota cheia: amanhã às 6h ou depois');
  s.time = DAY + 9 * H;
  markTaken(s, p);
  assert.equal(s.world.zonas[p.zone].dia, 2);
  assert.equal(s.world.zonas[p.zone][p.cat], 1);
  assert.equal(s.world.pickups[p.id], respawnAt(p, s.time), 'dia novo: tempo normal');
});

test('11.10: lugar sorteado sem gastar o gerador do save, e varia entre os lugares possíveis', () => {
  const p = find('lapa', 'manga-1');
  const s = createState(11), rng = s.rng, seen = new Set();
  for (let d = 0; d < 30; d++) { s.time = d * DAY + 9 * H; markTaken(s, p); seen.add(s.world.lugar[p.id]); }
  assert.equal(s.rng, rng, 'o gerador do save não andou');
  assert.equal(seen.size, spotsOf(p).length, `lugares usados: ${[...seen]}`);
  const where = spotOf(s, p), all = spotsOf(p)[s.world.lugar[p.id]];
  assert.deepEqual([where.x, where.y, where.z], all);
});

test('11.10: não brota perto do jogador nem na chuva; longe e seco, volta na hora', () => {
  const p = find('lapa', 'papelao-1');
  const s = createState(5);
  s.time = 10 * H;
  s.world.pickups[p.id] = s.time + 2;
  const at = spotOf(s, p);
  respawnTick(s, [p], { x: at.x + 3, z: at.z }, false);
  assert.equal(s.world.pickups[p.id], s.time + RESPAWN.postpone, 'perto: adia');
  s.world.pickups[p.id] = s.time + 2;
  respawnTick(s, [p], { x: at.x + 40, z: at.z }, true);
  assert.equal(s.world.pickups[p.id], s.time + RESPAWN.rainPause, 'chuva: pausa');
  s.world.pickups[p.id] = s.time + 2;
  respawnTick(s, [p], { x: at.x + 40, z: at.z }, false);
  assert.equal(s.world.pickups[p.id], s.time + 2, 'longe e seco: não mexe');
  s.world.pickups[p.id] = s.time + 200;
  respawnTick(s, [p], { x: at.x, z: at.z }, true);
  assert.equal(s.world.pickups[p.id], s.time + 200, 'longe de voltar: não mexe');
});

test('11.10: pegar pelo jogo usa o lugar atual e marca a volta (janela + cota)', () => {
  const p = find('santaTeresa', 'st-papelao-1');
  const s = createState(2);
  s.region = 'santaTeresa';
  s.time = 15 * H;
  s.world.lugar = { [p.id]: 1 };
  const [t] = createInteractables([], [p]);
  const r = perform(t, s);
  assert.equal(r.event, 'pickup');
  assert.ok(s.world.pickups[p.id] > s.time && inWindow(p, s.world.pickups[p.id]));
});

test('11.10: todos os lugares (originais e alternativos) estão no setor da zona, em cima de um chão e fora de paredes', () => {
  for (const def of Object.values(REGIONS)) {
    const boxes = recordBoxes(def).filter((b) => b.collide);
    for (const p of def.pickups) {
      const sec = p.zone.split(':')[1];
      const area = def.sectors.find((x) => x.id === sec).area;
      for (const [x, y, z] of spotsOf(p)) {
        const tag = `${def.id} ${p.id} (${x}, ${y}, ${z})`;
        assert.ok(x >= area[0] && x <= area[2] && z >= area[1] && z <= area[3], `${tag} fora do setor ${sec}`);
        const over = (b) => x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1;
        assert.ok(y < 0.2 || boxes.some((b) => over(b) && Math.abs(b.y1 - y) <= 0.06), `${tag} sem chão embaixo`);
        const wall = boxes.find((b) => over(b) && b.y0 < y + 0.3 && b.y1 > y + 0.3);
        assert.ok(!wall, `${tag} dentro de ${wall?.mat}`);
      }
    }
  }
});

test('11.10: save antigo, sem lugar nem zonas, carrega e o item fica no lugar original', () => {
  const s = createState(1);
  delete s.world.lugar; delete s.world.zonas;
  const save = JSON.parse(JSON.stringify(makeSave(s, { x: 0, y: 0, z: 0, yaw: 0 }, 'teste')));
  assert.equal(validate(save), null);
  assert.equal(validate({ ...save, state: { ...save.state, world: { ...save.state.world, lugar: 5 } } }), 'mundo inválido');
  const p = find('lapa', 'manga-2');
  assert.deepEqual(spotOf(s, p), { x: p.x, y: p.y, z: p.z });
  s.time = 9 * H;
  markTaken(s, p);
  assert.ok(s.world.zonas[p.zone] && s.world.lugar[p.id] !== undefined);
});
