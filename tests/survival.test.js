import { test } from 'node:test';
import { TIME, setTimeRate } from '../src/core/clock.js';
import assert from 'node:assert/strict';
import { createState } from '../src/core/state.js';
import { formatClock } from '../src/core/clock.js';
import { createSurvival, faint, pickupAvailable } from '../src/core/survival.js';
import { tickNeeds, levels, alertsFor, movementLimits } from '../src/needs/needs.js';
import { sleep, sleepPlace } from '../src/needs/rest.js';
import { addItem, removeItem, count, useItem, room } from '../src/inventory/inventory.js';
import { craft, RECIPES, canCraft } from '../src/crafting/recipes.js';
import { createInteractables, findTarget, perform } from '../src/interaction/interaction.js';

test('relógio: começa às 7h do dia 1 e formata', () => {
  const s = createState();
  assert.equal(formatClock(s.time), 'Dia 1 · 07:00');
  assert.equal(formatClock(s.time + 18 * 60), 'Dia 2 · 01:00');
});

test('necessidades caem nas taxas definidas por hora', () => {
  const s = createState();
  tickNeeds(s, 1, {});
  assert.equal(s.needs.sede, 74);
  assert.equal(s.needs.fome, 71);
  assert.equal(s.needs.energia, 81);
});

test('correr cansa o dobro; fome baixa cansa mais', () => {
  const a = createState(); tickNeeds(a, 1, { running: true });
  assert.equal(a.needs.energia, 77);
  const b = createState(); b.needs.fome = 10; tickNeeds(b, 1, {});
  assert.equal(b.needs.energia, 79);
});

test('saúde só cai com causa identificável e registra a causa', () => {
  const s = createState();
  s.needs.sede = 0;
  const causes = tickNeeds(s, 2, {});
  assert.deepEqual(causes, ['sede']);
  assert.equal(s.needs.saude, 92);
  assert.equal(s.health.causes.sede, 8);
  const ok = createState(); ok.needs.saude = 80; tickNeeds(ok, 1, {});
  assert.equal(ok.needs.saude, 81, 'recupera com tudo acima de 50');
});

test('avisos só quando o nível piora, com causa e solução', () => {
  const s = createState();
  const prev = levels(s);
  s.needs.sede = 35;
  const a = alertsFor(prev, levels(s));
  assert.equal(a.length, 1);
  assert.match(a[0].text, /bebedouro/);
  assert.equal(alertsFor(levels(s), levels(s)).length, 0);
  const p2 = levels(s); s.needs.saude = 45;
  assert.match(alertsFor(p2, levels(s), ['sede'])[0].text, /falta de água/);
});

test('cansaço extremo impede correr', () => {
  const s = createState(); s.needs.energia = 10;
  assert.deepEqual(movementLimits(s), { canRun: false, speedMult: 0.8 });
});

test('sobrevivência: ritmo padrão 1,5 min de jogo por s real; desmaio detectado', () => {
  const s = createState();
  const sv = createSurvival(s);
  assert.equal(TIME.rate, 1.5);
  sv.update(40, {});
  assert.equal(s.time, 7 * 60 + 60, '40 s reais = 1 h de jogo');
  s.needs.sede = 0; s.needs.saude = 1;
  const r = sv.update(60, {});
  assert.equal(r.fainted, true);
});

test('desmaio não é morte: acorda com o mínimo, causa explicada e água de alguém', () => {
  const s = createState(); s.needs.sede = 0; s.needs.saude = 0; s.health.causes = { sede: 60, fome: 5 };
  const r = faint(s);
  assert.match(r.why, /falta de água/);
  assert.equal(s.needs.saude, 30);
  assert.ok(s.needs.sede >= 25);
  assert.equal(count(s.inventory, 'garrafa_agua'), 1);
  assert.equal(s.stats.desmaios, 1);
});

test('inventário: empilha, respeita espaços e remove', () => {
  const inv = createState().inventory;
  assert.equal(addItem(inv, 'manga', 7), 7);
  assert.deepEqual(inv.items.map((i) => i.qty), [5, 2]);
  inv.slots = 2;
  assert.equal(addItem(inv, 'manga', 5), 3, 'só cabe o que sobra nas pilhas');
  assert.equal(room(inv, 'pao'), 0);
  assert.equal(removeItem(inv, 'manga', 6), 6);
  assert.equal(count(inv, 'manga'), 4);
});

test('usar item aplica efeito e devolve o que sobra', () => {
  const s = createState(); s.needs.sede = 30;
  addItem(s.inventory, 'garrafa_agua');
  const r = useItem(s, 'garrafa_agua');
  assert.ok(r.ok);
  assert.equal(s.needs.sede, 65);
  assert.equal(count(s.inventory, 'garrafa_vazia'), 1);
  assert.equal(useItem(s, 'papelao').ok, false);
});

test('receitas: cama de papelão e agasalho', () => {
  const s = createState();
  const cama = RECIPES.find((r) => r.id === 'cama_papelao');
  assert.equal(canCraft(s, cama).ok, false);
  addItem(s.inventory, 'papelao', 3); addItem(s.inventory, 'pano', 1);
  assert.ok(craft(s, 'cama_papelao').ok);
  assert.equal(count(s.inventory, 'papelao'), 1);
  assert.equal(craft(s, 'cama_papelao').ok, false, 'só uma cama');
  assert.ok(craft(s, 'agasalho').ok);
  assert.equal(count(s.inventory, 'papelao'), 0);
});

test('dormir: abrigo descansa mais que o chão e avança o relógio', () => {
  const a = createState(); a.needs.energia = 20; const t0 = a.time;
  const ra = sleep(a, 'abrigo');
  const b = createState(); b.needs.energia = 20;
  sleep(b, 'chao');
  assert.ok(a.needs.energia > b.needs.energia || ra.hours < 8);
  assert.equal(a.needs.energia, 100);
  assert.equal(a.time, t0 + ra.hours * 60);
  assert.ok(a.needs.sede < 80, 'sede cai durante o sono');
  const c = createState();
  assert.equal(sleepPlace(c, false), 'chao');
  addItem(c.inventory, 'cama_papelao');
  assert.equal(sleepPlace(c, false), 'papelao');
});

test('interação: pegar item, beber e encher garrafas, alvo à frente', () => {
  const s = createState(); s.needs.sede = 30;
  const list = createInteractables(
    [{ id: 'b', type: 'agua', x: 0, y: 0.15, z: -1 }],
    [{ id: 'g1', item: 'garrafa_vazia', x: 1, y: 0.15, z: 0, respawnH: 6 }]);
  const pos = { x: 0, y: 0.15, z: 0 };
  assert.equal(findTarget(list, s, pos, 0).id, 'b', 'olhando para -z acha o bebedouro');
  const g = findTarget(list, s, pos, -Math.PI / 2);
  assert.equal(g.id, 'g1');
  assert.equal(perform(g, s).event, 'pickup');
  assert.equal(pickupAvailable(s, 'g1'), false);
  s.time += 6 * 60;
  assert.equal(pickupAvailable(s, 'g1'), true, 'reaparece');
  const r = perform(list[0], s);
  assert.equal(s.needs.sede, 70);
  assert.match(r.text, /encheu 1 garrafa/);
  assert.equal(count(s.inventory, 'garrafa_agua'), 1);
});

test('ritmo 1,5 e ritmo original: mesmas necessidades por hora de JOGO (correndo, sentado, com fome)', () => {
  const run = (rate, ctx, setup = () => {}) => {
    setTimeRate(rate);
    const s = createState(); setup(s);
    const sv = createSurvival(s);
    const steps = Math.round(6 * 60 / rate / 0.05);          // 6 h de jogo em quadros de 50 ms
    for (let i = 0; i < steps; i++) sv.update(0.05, ctx);
    return { t: s.time, ...s.needs };
  };
  const cases = [[{}, undefined], [{ running: true }, undefined], [{ resting: 'sentado' }, undefined], [{}, (s) => { s.needs.fome = 10; s.needs.sede = 5; }]];
  for (const [ctx, setup] of cases) {
    const a = run(1, ctx, setup), b = run(1.5, ctx, setup);
    for (const k of Object.keys(a)) assert.ok(Math.abs(a[k] - b[k]) < 0.05, `${k}: ${a[k]} × ${b[k]} (${JSON.stringify(ctx)})`);
  }
  setTimeRate(1.5);
});
