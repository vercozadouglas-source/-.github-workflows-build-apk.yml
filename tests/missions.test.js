import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createState } from '../src/core/state.js';
import { addItem, count } from '../src/inventory/inventory.js';
import { slotAt } from '../src/npc/schedule.js';
import { initNpcState } from '../src/npc/npcs.js';
import { remember } from '../src/npc/relationship.js';
import { openConversation, choose } from '../src/npc/dialogue.js';
import { LAPA_NPCS } from '../src/npc/index.js';
import { createMissions } from '../src/missions/missions.js';
import { createEvents, garoaOf, isGaroa, nightOf, MARMITA } from '../src/events/events.js';
import { pickupAvailable } from '../src/core/survival.js';
import cida from '../src/npc/data/cida.js';
import jorge from '../src/npc/data/jorge.js';
import bia from '../src/npc/data/bia.js';

const at = (h, day = 1) => (day - 1) * 1440 + h * 60;
function setup(seed = 1) {
  const state = createState(seed);
  initNpcState(state, LAPA_NPCS);
  const missions = createMissions(state);
  return { state, missions };
}
const ctx = (s, missions, profile, h = s.time / 60) => ({ npc: { rel: s.npcs[profile.id].rel, slot: { ...slotAt(profile.agenda, s.time), pose: 'em_pe' } }, profile, state: s, now: s.time, hooks: missions.hooks });
const ids = (v) => v.options.map((o) => o.id);

test('missão: começa pedindo para falar com a Dona Cida; ela explica os dois caminhos', () => {
  const { state, missions } = setup();
  state.time = at(8);
  assert.match(missions.objective(), /Dona Cida/);
  const v = openConversation(ctx(state, missions, cida));
  assert.ok(ids(v).includes('m:noite:cida'));
  assert.ok(v.options.find((o) => o.id === 'm:noite:cida').mission);
  const r = choose(ctx(state, missions, cida), 'm:noite:cida');
  assert.match(r.line, /Jorge/); assert.match(r.line, /Bia/);
  assert.match(missions.objective(), /Jorge.*Bia/);
  assert.ok(!ids(r).includes('m:noite:cida'), 'não repete a opção');
});

test('caminho A (Jorge): desconfiado recusa; neutro pede 2 garrafas; entrega libera o barraco', () => {
  const { state, missions } = setup();
  state.time = at(14);
  assert.equal(missions.canSleep('abrigo-zinco').ok, false, 'sem licença não dorme no barraco');
  let r = choose(ctx(state, missions, jorge), 'm:noite:jorge');
  assert.match(r.line, /Nem te conheço/);
  remember(state.npcs.jorge.rel, jorge, 'deu_item', state.time, 8);   // ganhou um pouco de confiança
  r = choose(ctx(state, missions, jorge), 'm:noite:jorge');
  assert.match(r.line, /garrafas PET/);
  assert.match(missions.objective(), /2 garrafas/);
  let o = r.options.find((x) => x.id === 'm:noite:garrafas');
  assert.ok(o.disabled, 'sem garrafas: botão desativado');
  addItem(state.inventory, 'garrafa_vazia', 2);
  o = openConversation(ctx(state, missions, jorge)).options.find((x) => x.id === 'm:noite:garrafas');
  assert.ok(!o.disabled);
  r = choose(ctx(state, missions, jorge), 'm:noite:garrafas');
  assert.equal(count(state.inventory, 'garrafa_vazia'), 0);
  assert.equal(missions.canSleep('abrigo-zinco').ok, true);
  assert.match(missions.objective(), /barraco do Jorge/);
  // dormir de dia não conclui
  assert.equal(missions.afterSleep({ poiId: 'abrigo-zinco', startedAt: at(15) }), null);
  const epi = missions.afterSleep({ poiId: 'abrigo-zinco', startedAt: at(21), garoa: true });
  assert.match(epi.text, /Jorge/);
  assert.equal(missions.objective(), null);
  assert.equal(state.missions.noite.path, 'jorge');
  assert.ok(state.npcs.jorge.rel.memory.some((m) => m.type === 'vizinho'));
});

test('caminho B (Bia): pede cama de papelão; com a cama libera a marquise; conclui dormindo lá', () => {
  const { state, missions } = setup();
  state.time = at(13);
  assert.equal(missions.canSleep('marquise-2').ok, false);
  let r = choose(ctx(state, missions, bia), 'm:noite:bia');
  assert.match(r.line, /cama de papelão/);
  assert.match(missions.objective(), /cama de papelão/);
  addItem(state.inventory, 'cama_papelao', 1);
  r = choose(ctx(state, missions, bia), 'm:noite:bia');
  assert.equal(missions.canSleep('marquise-2').ok, true);
  const epi = missions.afterSleep({ poiId: 'marquise-2', startedAt: at(2, 2) });
  assert.match(epi.text, /Bia/);
  assert.equal(state.missions.noite.path, 'bia');
  assert.equal(count(state.inventory, 'manga'), 1);
});

test('licença some se a relação estragar', () => {
  const { state, missions } = setup();
  state.time = at(13);
  addItem(state.inventory, 'cama_papelao', 1);
  choose(ctx(state, missions, bia), 'm:noite:bia');
  assert.equal(missions.canSleep('marquise-2').ok, true);
  choose(ctx(state, missions, bia), 'grosso');
  choose(ctx(state, missions, bia), 'grosso');
  const c = missions.canSleep('marquise-2');
  assert.equal(c.ok, false); assert.match(c.text, /Bia/);
});

test('garoa: 1ª noite sempre; janela 22h-5h; sorteio guardado no estado', () => {
  const { state } = setup(7);
  assert.equal(garoaOf(state, 1), true);
  assert.equal(isGaroa(state, at(21)), false);
  assert.equal(isGaroa(state, at(23)), true);
  assert.equal(isGaroa(state, at(3, 2)), true);
  assert.equal(isGaroa(state, at(6, 2)), false);
  assert.equal(nightOf(at(3, 2)), 1);
  const g2 = garoaOf(state, 2);
  assert.equal(garoaOf(state, 2), g2, 'mesmo resultado na segunda consulta');
  const a = createState(42), b = createState(42);
  for (let d = 2; d < 20; d++) assert.equal(garoaOf(a, d), garoaOf(b, d), 'mesma semente, mesmo tempo');
});

test('eventos ao dormir: garoa ao relento estraga a cama; abrigado não acontece nada', () => {
  const { state } = setup();
  const ev = createEvents(state, { profiles: { cida, jorge, bia }, npcPos: () => ({ x: 999, z: 999, hidden: false }) });
  addItem(state.inventory, 'cama_papelao', 1);
  const dry = ev.beforeSleep({ sheltered: true, startedAt: at(23) });
  assert.equal(dry.notes.length, 0); assert.equal(dry.maxHours, 10);
  const wet = ev.beforeSleep({ sheltered: false, startedAt: at(23) });
  assert.equal(wet.place, 'chao'); assert.equal(wet.maxHours, 4);
  assert.equal(count(state.inventory, 'cama_papelao'), 0);
  assert.match(wet.notes.join(' '), /encharcou/);
  const day = ev.beforeSleep({ sheltered: false, startedAt: at(14) });
  assert.equal(day.notes.length, 0, 'de dia: sem evento');
});

test('eventos do dia: aviso de garoa, marmita no banco, pão da Dona Cida amiga', () => {
  const { state } = setup(3);
  const pos = { x: -14, z: 6.5 };
  const ev = createEvents(state, { profiles: { cida, jorge, bia }, npcPos: (id) => ({ x: id === 'cida' ? -14 : 999, z: id === 'cida' ? 5.4 : 999, hidden: false }) });
  assert.equal(pickupAvailable(state, MARMITA.id), false, 'marmita começa escondida');
  state.time = at(19.5);
  assert.match(ev.update({ sector: 'praca', pos }).map((m) => m.text).join(' '), /garoar/);
  // Dona Cida amiga, perto, fechando a barraca
  remember(state.npcs.cida.rel, cida, 'ajudou', at(8, 2), 30);
  state.time = at(11.6, 2);
  assert.match(ev.update({ sector: 'praca', pos }).map((m) => m.text).join(' '), /Sobrou esse pão/);
  assert.equal(count(state.inventory, 'pao'), 1);
  state.time += 1;
  ev.update({ sector: 'praca', pos });
  assert.equal(count(state.inventory, 'pao'), 1, 'só uma vez por dia');
  // Marmita: em algum dos próximos dias aparece ao meio-dia e some às 18h se ninguém pegar
  let seen = false;
  for (let d = 2; d < 12 && !seen; d++) {
    state.time = at(12, d); ev.update({ sector: 'praca', pos });
    seen = pickupAvailable(state, MARMITA.id);
    if (seen) { state.time = at(18, d); ev.update({ sector: 'praca', pos }); assert.equal(pickupAvailable(state, MARMITA.id), false); }
  }
  assert.ok(seen, 'marmita apareceu em pelo menos um dia');
});
