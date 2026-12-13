import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validate, makeSave, writeSave, readSave } from '../src/save/save.js';
import { ALL_NPCS, ST_NPCS, LAPA_NPCS } from '../src/npc/index.js';
import { initNpcState, createNpcSim } from '../src/npc/npcs.js';
import { createMissions } from '../src/missions/missions.js';
import { createEvents } from '../src/events/events.js';
import { runActivity } from '../src/activities/activities.js';
import { travel } from '../src/core/survival.js';
import { addItem, count } from '../src/inventory/inventory.js';
import { REGIONS } from '../src/world/regions.js';
import { daylightAt } from '../src/world/daylight.js';

// Save REAL gerado pelo código da etapa 9 (commit 5b2a141, a versão testada no celular): sem região, sem NPCs de Santa Teresa,
// sem a missão da pochete e sem atividades. Precisa carregar e seguir jogável na versão atual.
const OLD = JSON.parse(readFileSync(new URL('./fixtures/save-etapa9.json', import.meta.url)));

/** Mesmos passos de gameplay.load (sem DOM). */
function loadLikeGame(data) {
  const state = JSON.parse(JSON.stringify(data.state));
  state.region ||= 'lapa';
  initNpcState(state, ALL_NPCS);
  const missions = createMissions(state);
  return { state, missions };
}

test('Save da etapa 9: válido, carrega na Lapa com tudo o que tinha', () => {
  assert.equal(validate(OLD), null);
  assert.equal(OLD.state.region, undefined, 'é mesmo um save de antes da etapa 10');
  const { state, missions } = loadLikeGame(OLD);
  assert.equal(state.region, 'lapa');
  assert.equal(state.time, OLD.state.time);
  assert.deepEqual(state.inventory, OLD.state.inventory);
  assert.deepEqual(state.npcs.jorge.rel, OLD.state.npcs.jorge.rel, 'memória do Jorge preservada');
  assert.equal(state.missions.noite.step, 'cida', 'missão da Lapa continua de onde estava');
  for (const p of ST_NPCS) assert.ok(state.npcs[p.id], `${p.id} ganha estado novo`);
  assert.equal(missions.journal().length, 1, 'a pochete só aparece quando achada');
  assert.match(missions.objective('lapa'), /Cida/);
});

test('Save da etapa 9: segue jogável (NPCs, eventos, viagem, atividades, luz) e salva de novo no formato atual', () => {
  const { state } = loadLikeGame(OLD);
  const lapa = createNpcSim(LAPA_NPCS, state);
  const ev = createEvents(state, { profiles: Object.fromEntries(ALL_NPCS.map((p) => [p.id, p])), npcPos: () => ({ x: 1e6, z: 1e6, hidden: true }) });
  for (let i = 0; i < 120; i++) { state.time += 1; lapa.update(0.5, { x: 0, z: 2 }); ev.update({ sector: 'praca', pos: { x: 0, z: 2 } }); }
  travel(state, 15, 'a_pe'); state.region = 'santaTeresa';
  const st = createNpcSim(ST_NPCS, state); st.settle();
  state.world.permissoes.feira = true;
  state.time = Math.floor(state.time / 1440) * 1440 + 1440 + 9 * 60; st.settle();
  const r = runActivity(state, REGIONS.santaTeresa.pois.find((p) => p.id === 'banca-neide'));
  assert.equal(r.event, 'work', r.text);
  assert.ok(state.world.atividades, 'campo novo criado na hora');
  assert.ok(daylightAt(state.time).hemi > 0);
  addItem(state.inventory, 'latinha', 1);
  const mem = new Map(), storage = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)) };
  assert.equal(writeSave(makeSave(state, OLD.player, 'Feirinha'), storage).ok, true);
  const back = readSave(storage);
  assert.equal(back.status, 'ok');
  assert.equal(back.data.state.region, 'santaTeresa');
  assert.equal(count(back.data.state.inventory, 'latinha'), 1);
});
