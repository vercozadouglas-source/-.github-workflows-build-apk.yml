// 11.2b: clima (limpo, nublado, chuva de dia, garoa), avisos e efeito moderado ao relento.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createState } from '../src/core/state.js';
import { addItem, count } from '../src/inventory/inventory.js';
import { initNpcState } from '../src/npc/npcs.js';
import { ALL_NPCS } from '../src/npc/index.js';
import { createEvents } from '../src/events/events.js';
import { tickNeeds } from '../src/needs/needs.js';
import { runActivity } from '../src/activities/activities.js';
import { RAIN, dayWeather, sortToday, rainOfDay, rainAt, coverAt, weatherAt, isCovered, storedDay } from '../src/weather/weather.js';
import { baseCover } from '../src/world/clouds.js';

const at = (h, day = 1) => (day - 1) * 1440 + h * 60;
const profiles = Object.fromEntries(ALL_NPCS.map((p) => [p.id, p]));
function setup(seed = 1) {
  const state = createState(seed);
  initNpcState(state, ALL_NPCS);
  const ev = createEvents(state, { profiles, npcPos: () => ({ x: 999, z: 999, hidden: false }) });
  return { state, ev };
}
const rainy = (state, d, ini = 12 * 60, fim = 13.5 * 60) => (state.events.clima[d] = { tipo: 'chuva', ini, fim });

test('tempo do dia: sorteado uma vez, guardado, 1º dia limpo, números dentro do combinado', () => {
  const s = createState(7);
  assert.equal(dayWeather(s, 1).tipo, 'limpo');
  const w2 = dayWeather(s, 2), rng = s.rng;
  assert.equal(dayWeather(s, 2), w2, 'segunda consulta não sorteia de novo');
  assert.equal(s.rng, rng);
  const a = createState(42), b = createState(42);
  for (let d = 2; d < 30; d++) assert.deepEqual(dayWeather(a, d), dayWeather(b, d), 'mesma semente, mesmo tempo');
  let chuva = 0, nublado = 0;
  const N = 4000, big = createState(3);
  for (let d = 2; d < N + 2; d++) {
    const w = dayWeather(big, d);
    if (w.tipo === 'chuva') {
      chuva++;
      assert.ok(w.ini >= RAIN.startFrom && w.ini <= RAIN.startTo);
      assert.ok(w.fim - w.ini >= RAIN.durMin && w.fim - w.ini <= RAIN.durMax);
    } else if (w.tipo === 'nublado') nublado++;
  }
  assert.ok(Math.abs(chuva / N - RAIN.chance) < 0.03, `chuva ${chuva / N}`);
  assert.ok(Math.abs(nublado / (N - chuva) - RAIN.cloudyChance) < 0.03, `nublado ${nublado / (N - chuva)}`);
});

test('sorteio só a partir das 5h; quem desenha só lê', () => {
  const s = createState(5);
  assert.equal(sortToday(s, at(4, 3)), undefined);
  assert.equal(storedDay(s, 3), undefined);
  rainAt(s, at(12, 3)); coverAt(s, at(12, 3)); weatherAt(s, at(12, 3));
  assert.equal(storedDay(s, 3), undefined, 'ler o clima não sorteia');
  assert.ok(sortToday(s, at(5, 3)));
});

test('chuva começa e termina aos poucos; céu fecha antes', () => {
  const w = { tipo: 'chuva', ini: 720, fim: 810 };
  assert.equal(rainOfDay(w, 719), 0);
  assert.ok(rainOfDay(w, 730) > 0 && rainOfDay(w, 730) < 1);
  assert.equal(rainOfDay(w, 760), 1);
  assert.ok(rainOfDay(w, 820) > 0 && rainOfDay(w, 820) < 1);
  assert.equal(rainOfDay(w, 831), 0);
  assert.equal(rainOfDay({ tipo: 'limpo' }, 760), 0);
  const s = createState(1); rainy(s, 3, 720, 810);
  assert.ok(coverAt(s, at(12, 3)) >= 0.94, 'céu fechado quando começa');
  assert.ok(coverAt(s, at(11, 3)) > baseCover(at(11, 3)), 'já fechando 1 h antes');
  assert.equal(weatherAt(s, at(12.5, 3)).tipo, 'chuva');
  s.events.clima[4] = { tipo: 'nublado' };
  assert.ok(coverAt(s, at(12, 4)) >= 0.7);
  assert.equal(weatherAt(s, at(12, 4)).tipo, 'nublado');
});

test('sempre há aviso antes da chuva; começo e fim avisados', () => {
  const { state, ev } = setup();
  rainy(state, 2, 12 * 60, 13 * 60);
  const msgs = [];
  for (let t = at(9, 2); t < at(15, 2); t++) { state.time = t; for (const m of ev.update({ sector: 'praca', pos: { x: 0, y: 0, z: 0 }, covered: true })) msgs.push([t, m.text]); }
  const iAviso = msgs.findIndex(([, x]) => /Vai chover/.test(x)), iIni = msgs.findIndex(([, x]) => /Começou a chover/.test(x));
  assert.ok(iAviso >= 0 && iIni > iAviso, 'aviso antes do começo');
  assert.ok(msgs[iIni][0] - msgs[iAviso][0] >= 55, 'pelo menos ~1 h de antecedência');
  assert.ok(msgs.some(([, x]) => /A chuva passou/.test(x)));
});

test('energia: andando na chuva ao relento cansa 1,5×; sem dano direto à saúde', () => {
  const a = createState(1), b = createState(1);
  tickNeeds(a, 1, {}); tickNeeds(b, 1, { chuva: true });
  assert.equal(85 - a.needs.energia, 4);
  assert.equal(85 - b.needs.energia, 6);
  assert.equal(b.needs.saude, a.needs.saude);
});

test('cama de papelão: aviso ao pegar chuva, encharca só depois de 30 min seguidos ao relento; coberto protege', () => {
  const { state, ev } = setup();
  rainy(state, 2, 12 * 60, 14 * 60);
  addItem(state.inventory, 'cama_papelao', 1);
  const run = (from, to, covered) => { const out = []; for (let t = from; t < to; t++) { state.time = t; out.push(...ev.update({ sector: 'praca', pos: { x: 0, y: 0, z: 0 }, covered }).map((m) => m.text)); } return out; };
  run(at(12, 2), at(12.5, 2), true);
  assert.equal(count(state.inventory, 'cama_papelao'), 1, 'coberto: nada acontece');
  const m1 = run(at(12.5, 2), at(12.5, 2) + 20, false);
  assert.ok(m1.some((x) => /molhando a sua cama/.test(x)));
  run(at(12.5, 2) + 20, at(12.5, 2) + 25, true);                            // entrou debaixo do toldo: zera
  run(at(12.5, 2) + 25, at(12.5, 2) + 50, false);
  assert.equal(count(state.inventory, 'cama_papelao'), 1, '25 min não bastam (contagem zerou no toldo)');
  const m2 = run(at(12.5, 2) + 50, at(12.5, 2) + 60, false);
  assert.equal(count(state.inventory, 'cama_papelao'), 0);
  assert.ok(m2.some((x) => /encharcou/.test(x)));
});

test('dormir de dia na chuva: ao relento molha; coberto ou no abrigo não', () => {
  const { state, ev } = setup();
  rainy(state, 2, 12 * 60, 14 * 60);
  addItem(state.inventory, 'cama_papelao', 2);
  assert.equal(ev.beforeSleep({ sheltered: false, covered: true, startedAt: at(12.5, 2) }).chuva, false);
  assert.equal(ev.beforeSleep({ sheltered: true, startedAt: at(12.5, 2) }).chuva, false);
  const wet = ev.beforeSleep({ sheltered: false, startedAt: at(11.5, 2) });   // vai chover logo depois de deitar
  assert.equal(wet.chuva, true); assert.equal(wet.place, 'chao'); assert.equal(wet.maxHours, 4);
  assert.equal(count(state.inventory, 'cama_papelao'), 1);
  assert.equal(ev.beforeSleep({ sheltered: false, startedAt: at(16, 2) }).chuva, false, 'depois da chuva: normal');
});

test('feira fecha na chuva; cobertura por retângulo e altura', () => {
  const { state } = setup();
  rainy(state, 2, 7 * 60, 9 * 60);
  state.time = at(8, 2); state.world.permissoes.feira = true;
  const r = runActivity(state, { act: 'feira', x: 0, z: 0 });
  assert.match(r.text, /chuva/);
  assert.equal(r.event, undefined, 'não trabalha');
  const covers = [{ x0: 0, z0: 0, x1: 2, z1: 2, y: 3 }];
  assert.equal(isCovered(covers, { x: 1, y: 0.15, z: 1 }), true);
  assert.equal(isCovered(covers, { x: 1, y: 4, z: 1 }), false, 'em cima do toldo não protege');
  assert.equal(isCovered(covers, { x: 3, y: 0.15, z: 1 }), false);
  assert.equal(isCovered(undefined, { x: 1, y: 0, z: 1 }), false);
});

test('save antigo sem clima continua funcionando', () => {
  const s = createState(9); delete s.events.clima;
  assert.equal(rainAt(s, at(12, 3)), 0);
  assert.ok(dayWeather(s, 3));
  assert.ok(s.events.clima[3]);
});

test('11.2c: o que cai e chão molhado (garoa x chuva), molha e seca aos poucos', async () => {
  const { precipAt, wetnessAt, WET } = await import('../src/weather/weather.js');
  const s = createState(1);
  rainy(s, 2, 12 * 60, 13 * 60);
  assert.deepEqual(precipAt(s, at(11, 2)), { kind: null, k: 0 });
  assert.equal(precipAt(s, at(12.5, 2)).kind, 'chuva');
  assert.equal(wetnessAt(s, at(11.9, 2)), 0);
  assert.equal(wetnessAt(s, at(12.5, 2)), 1);
  const w1 = wetnessAt(s, at(14, 2)), w2 = wetnessAt(s, at(15, 2));
  assert.ok(w1 > w2 && w2 > 0, 'secando');
  assert.equal(wetnessAt(s, at(16, 2)), 0, 'seco 2 h depois');
  s.events.garoa[2] = true;
  assert.equal(precipAt(s, at(21.9, 2)).kind, null);
  assert.equal(precipAt(s, at(23, 2)).kind, 'garoa');
  assert.equal(precipAt(s, at(3, 3)).k, 1);
  assert.equal(precipAt(s, at(5.5, 3)).kind, null);
  assert.equal(wetnessAt(s, at(3, 3)), WET.garoa, 'garoa molha menos que chuva');
  assert.ok(wetnessAt(s, at(6, 3)) > 0 && wetnessAt(s, at(8, 3)) === 0);
  let prev = 0;
  for (let t = at(11, 2); t < at(17, 2); t++) { const w = wetnessAt(s, t); assert.ok(Math.abs(w - prev) <= 1 / WET.chuvaIn + 1e-9); prev = w; }
});
