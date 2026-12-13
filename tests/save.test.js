import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createState } from '../src/core/state.js';
import { addItem } from '../src/inventory/inventory.js';
import { initNpcState } from '../src/npc/npcs.js';
import { LAPA_NPCS } from '../src/npc/index.js';
import { remember } from '../src/npc/relationship.js';
import { createMissions } from '../src/missions/missions.js';
import jorge from '../src/npc/data/jorge.js';
import { makeSave, writeSave, readSave, summary, eraseAll, gameKeys, SAVE_KEY, PREFIX } from '../src/save/save.js';

// localStorage de mentira, com a mesma interface
class Mem {
  constructor() { this.m = new Map(); }
  get length() { return this.m.size; }
  key(i) { return [...this.m.keys()][i] ?? null; }
  getItem(k) { return this.m.has(k) ? this.m.get(k) : null; }
  setItem(k, v) { this.m.set(k, String(v)); }
  removeItem(k) { this.m.delete(k); }
}
function played() {
  const s = createState(5);
  initNpcState(s, LAPA_NPCS);
  createMissions(s);
  s.time = 1440 + 6 * 60 + 10;
  s.needs.sede = 41.5;
  addItem(s.inventory, 'pao', 2);
  remember(s.npcs.jorge.rel, jorge, 'ofendeu', 100);
  s.missions.noite.step = 'dormir';
  s.world.permissoes['abrigo-zinco'] = true;
  s.events.garoa[1] = true;
  return s;
}

test('salvar e carregar devolve o mesmo estado e o ponto seguro', () => {
  const st = new Mem(), s = played();
  assert.equal(readSave(st).status, 'vazio');
  assert.ok(writeSave(makeSave(s, { x: 45, y: 0.15, z: -8, yaw: 1 }, 'Sob o viaduto'), st).ok);
  const r = readSave(st);
  assert.equal(r.status, 'ok');
  assert.deepEqual(r.data.state, JSON.parse(JSON.stringify(s)));
  assert.deepEqual(r.data.player, { x: 45, y: 0.15, z: -8, yaw: 1 });
  assert.equal(summary(r.data), 'Dia 2, de manhã · Sob o viaduto');
  assert.equal(r.data.state.npcs.jorge.rel.memory[0].type, 'ofendeu', 'memória dos NPCs');
  assert.equal(r.data.state.missions.noite.step, 'dormir', 'missão');
  assert.equal(r.data.state.rng, s.rng, 'semente do sorteio');
});

test('save corrompido ou de outra versão não é usado', () => {
  const st = new Mem();
  st.setItem(SAVE_KEY, '{"format":1,"state":');
  assert.deepEqual(readSave(st), { status: 'invalido', reason: 'arquivo corrompido' });
  const d = makeSave(played(), { x: 0, y: 0, z: 0, yaw: 0 });
  st.setItem(SAVE_KEY, JSON.stringify({ ...d, format: 99 }));
  assert.equal(readSave(st).status, 'invalido');
  d.state.needs.sede = 'muita';
  st.setItem(SAVE_KEY, JSON.stringify(d));
  assert.equal(readSave(st).reason, 'estado inválido');
});

test('apagar remove tudo do jogo (save e configurações) e nada mais', () => {
  const st = new Mem();
  writeSave(makeSave(played(), { x: 0, y: 0, z: 0, yaw: 0 }), st);
  st.setItem(PREFIX + 'settings.v1', '{"quality":"alto"}');
  st.setItem('outro.app', 'fica');
  const r = eraseAll(st);
  assert.equal(r.removed.length, 2);
  assert.deepEqual(r.left, []);
  assert.deepEqual(gameKeys(st), []);
  assert.equal(readSave(st).status, 'vazio', 'não dá para continuar depois de apagar');
  assert.equal(st.getItem('outro.app'), 'fica');
});

test('sem armazenamento disponível o jogo não quebra', () => {
  assert.equal(writeSave({}, null).ok, false);
  assert.equal(readSave(null).status, 'vazio');
  assert.deepEqual(eraseAll(null), { removed: [], left: [] });
});
