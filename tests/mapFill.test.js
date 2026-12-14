import { test } from 'node:test';
import assert from 'node:assert/strict';
import { REGIONS } from '../src/world/regions.js';
import { perDay } from '../src/world/respawn.js';
import { LAPA_NAV } from '../src/world/navgraph.js';
import { ST_NAV } from '../src/world/regions/santaTeresaNav.js';
import { ITEMS } from '../src/inventory/items.js';
import { NEEDS, RULES } from '../src/needs/config.js';
import { createInteractables, perform } from '../src/interaction/interaction.js';
import { createState } from '../src/core/state.js';

// 11.4: preenchimento do mapa. Comida no chão medida, e nada novo atravessado nos caminhos dos NPCs.

/** Builder falso: guarda as caixas (com colisão) e os pontos que os setores registram. */
function recordRegion(def) {
  const boxes = [], pois = [];
  const b = {
    box(mat, x0, y0, z0, x1, y1, z1, collide = true) { boxes.push({ mat, x0, y0, z0, x1, y1, z1, collide }); },
    cover() {}, light() {}, poi(type, x, y, z) { pois.push({ type, x, y, z }); },
  };
  for (const s of def.sectors) s.build(b);
  return { boxes, pois };
}

const FLOOR = new Set(['asphalt', 'pavement', 'cobble', 'concrete', 'concreteS', 'azulejo', 'wood']);

/** Fome reposta por dia pelos itens do chão (24 h / reaparecimento × fome do item). Itens de evento (marmita) ficam fora. */
export function groundFoodPerDay(def) {
  let fome = 0;
  for (const p of def.pickups) {
    const f = ITEMS[p.item]?.use?.fome;
    if (f > 0 && p.respawnH < 1000) fome += perDay(p) * f;
  }
  return fome;
}
const dailyNeed = NEEDS.fome.decay * 16 + NEEDS.fome.decay * RULES.sleepDecayMult * 8;   // ≈ 83

test('11.4: comida grátis no chão da Lapa entre 1,3× e 1,7× o consumo diário (era ≈ 3,1×)', () => {
  const r = groundFoodPerDay(REGIONS.lapa) / dailyNeed;
  assert.ok(r >= 1.3 && r <= 1.7, `Lapa: ${r.toFixed(2)}× o consumo`);
  assert.ok(groundFoodPerDay(REGIONS.santaTeresa) / dailyNeed < 1, 'Santa Teresa continua abaixo do consumo');
});

test('11.4: recicláveis no chão da Lapa ≥ 40 por dia', () => {
  const rec = REGIONS.lapa.pickups.filter((p) => p.item === 'garrafa_vazia' || p.item === 'papelao')
    .reduce((s, p) => s + perDay(p), 0);
  assert.ok(rec >= 40, `recicláveis/dia: ${rec}`);
});

test('11.4b: recicláveis no chão: Santa Teresa 20-26/dia, Méier 5-8/dia; Méier sem comida; Santa Teresa com a comida de antes', () => {
  const rec = (id) => REGIONS[id].pickups.filter((p) => p.item === 'garrafa_vazia' || p.item === 'papelao').reduce((a, p) => a + perDay(p), 0);
  assert.ok(rec('santaTeresa') >= 20 && rec('santaTeresa') <= 26, `ST: ${rec('santaTeresa')}`);
  assert.ok(rec('meier') >= 5 && rec('meier') <= 8, `Méier: ${rec('meier')}`);
  assert.equal(groundFoodPerDay(REGIONS.meier), 0);
  assert.equal(Math.round(groundFoodPerDay(REGIONS.santaTeresa)), 36, 'ST: 2 mangas/dia, sem mudança');
});

test('11.4b: itens novos de Santa Teresa e do Méier estão dentro de um setor da região', () => {
  for (const id of ['santaTeresa', 'meier']) {
    const def = REGIONS[id], ids = new Set();
    for (const p of def.pickups) {
      assert.ok(!ids.has(p.id), `id repetido ${p.id}`); ids.add(p.id);
      assert.ok(def.sectors.some(({ area: [x0, z0, x1, z1] }) => p.x >= x0 && p.x <= x1 && p.z >= z0 && p.z <= z1), `${id}: ${p.id} fora dos setores`);
    }
  }
});

// Encostos que já existiam antes da 11.4 (o NPC passa raspando; conferido com a versão anterior): não aumentar esta lista.
const KNOWN = new Set(['lapa becoS→becoMeio bin', 'lapa becoN→descanso trunk']);

test('11.4: nenhum objeto novo com colisão em cima das ligações do grafo de caminhos dos NPCs', () => {
  for (const [id, nav] of [['lapa', LAPA_NAV], ['santaTeresa', ST_NAV]]) {
    const { boxes } = recordRegion(REGIONS[id]);
    const solid = boxes.filter((q) => q.collide && !FLOOR.has(q.mat) && q.y1 - q.y0 > 0.3 && q.y1 - q.y0 < 6);
    const M = 0.2;
    for (const [a, c] of nav.EDGES) {
      const A = nav.NODES[a], C = nav.NODES[c], n = Math.ceil(Math.hypot(C.x - A.x, C.z - A.z) / 0.25);
      for (let i = 0; i <= n; i++) {
        const x = A.x + (C.x - A.x) * i / n, z = A.z + (C.z - A.z) * i / n;
        for (const q of solid) {
          if (!(x > q.x0 - M && x < q.x1 + M && z > q.z0 - M && z < q.z1 + M)) continue;
          const key = `${id} ${a}→${c} ${q.mat}`;
          assert.ok(KNOWN.has(key), `${key} em (${x.toFixed(1)}, ${z.toFixed(1)})`);
        }
      }
    }
  }
});

test('11.4: pertences de outras pessoas sob o viaduto: dá para olhar, não para pegar', () => {
  const pois = REGIONS.lapa.pois.filter((p) => p.type === 'alheio');
  assert.equal(pois.length, 3);   // 11.7a: o vão da Kelly é o terceiro
  const list = createInteractables(pois, []);
  const st = createState();
  const before = JSON.stringify(st.inventory);
  for (const t of list) {
    const r = perform(t, st);
    assert.ok(r.text.length > 20 && !r.event);
  }
  assert.equal(JSON.stringify(st.inventory), before, 'olhar não muda a mochila');
});
