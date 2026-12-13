import { test } from 'node:test';
import assert from 'node:assert/strict';
import { REGIONS } from '../src/world/regions.js';
import { ST_NPCS, LAPA_NPCS, ALL_NPCS } from '../src/npc/index.js';
import { createState } from '../src/core/state.js';
import { createNpcSim, initNpcState } from '../src/npc/npcs.js';
import { addItem, count } from '../src/inventory/inventory.js';
import { runActivity } from '../src/activities/activities.js';
import { createInteractables, perform } from '../src/interaction/interaction.js';
import { RECIPES, craft } from '../src/crafting/recipes.js';
import { offersFor, doTrade } from '../src/economy/trade.js';
import { remember } from '../src/npc/relationship.js';
import { makeSave, writeSave, readSave } from '../src/save/save.js';

const poi = (region, id) => REGIONS[region].pois.find((p) => p.id === id);
const at = (s, h, day = 2) => { s.time = (day - 1) * 1440 + h * 60; };

function setup(h, seed = 21) {
  const s = createState(seed);
  initNpcState(s, ALL_NPCS);
  at(s, h);
  const sim = createNpcSim(ST_NPCS, s);
  sim.settle();
  return { s, sim };
}

test('Atividades estão nos mapas, com rótulo e regra conhecida', () => {
  const acts = Object.values(REGIONS).flatMap((r) => r.pois.filter((p) => p.type === 'atividade'));
  assert.ok(acts.length >= 4);
  for (const a of acts) {
    assert.ok(['feira', 'catar'].includes(a.act), a.id);
    assert.ok(a.label, a.id);
    if (a.act === 'catar') assert.ok(a.yields && a.veil, a.id);
  }
  const list = createInteractables(REGIONS.santaTeresa.pois, []);
  assert.ok(list.some((t) => t.id === 'banca-neide'), 'aparece como interação');
});

test('Barraca da Neide: só com confiança/licença, com ela presente, uma vez por dia; o tempo passa e cansa', () => {
  const { s } = setup(9);
  const banca = poi('santaTeresa', 'banca-neide');
  assert.match(runActivity(s, banca).text, /não te conhece/, 'sem licença nem amizade, ela recusa');
  assert.equal(count(s.inventory, 'manga'), 0);
  s.world.permissoes.feira = true;                       // caminho A da missão da pochete
  const e0 = s.needs.energia, t0 = s.time;
  const r = runActivity(s, banca);
  assert.equal(r.event, 'work');
  assert.equal(s.time - t0, 60);
  assert.ok(s.needs.energia < e0, 'trabalhar cansa');
  assert.equal(count(s.inventory, 'manga'), 2);
  assert.match(runActivity(s, banca).text, /Já me ajudou/, 'só uma vez por manhã');
  // Depois das 13h: desmontar (outra recompensa, também uma vez)
  const { s: s2 } = setup(13.6);
  s2.world.permissoes.feira = true;
  const r2 = runActivity(s2, banca);
  assert.equal(r2.event, 'work', r2.text);
  assert.equal(count(s2.inventory, 'papelao'), 2);
  // À noite a barraca está fechada
  const { s: s3 } = setup(20);
  s3.world.permissoes.feira = true;
  assert.match(runActivity(s3, banca).text, /desmontada/);
});

test('Barraca: Neide amiga também deixa ajudar; muito cansado, não dá', () => {
  const { s } = setup(8);
  for (let i = 0; i < 3; i++) remember(s.npcs.neide.rel, ST_NPCS.find((p) => p.id === 'neide'), 'ajudou', s.time);
  s.needs.energia = 10;
  assert.match(runActivity(s, poi('santaTeresa', 'banca-neide')).text, /cansado/);
  s.needs.energia = 80;
  assert.equal(runActivity(s, poi('santaTeresa', 'banca-neide')).event, 'work');
});

test('Catar: rende latinha, a lixeira esvazia por umas horas e o Damião tem preferência', () => {
  const { s } = setup(16);
  const lix = poi('santaTeresa', 'lixeira-largo');
  // Damião às 16h está na ladeira: lixeira livre
  const r = runActivity(s, lix);
  assert.equal(r.event, 'work');
  assert.match(runActivity(s, lix).text, /mais tarde/, 'acabou de ser revirada');
  s.time += 7 * 60;
  s.npcs.damiao.spot = 'escBaixo'; s.npcs.damiao.x = -32.5; s.npcs.damiao.z = -2.2;
  assert.equal(runActivity(s, lix).event, 'work', 'depois de umas horas, rende de novo');
  // Damião na lixeira: deixa para ele (e não gasta tempo)
  const { s: s2 } = setup(16);
  Object.assign(s2.npcs.damiao, { spot: 'lixo', x: -5, z: -9.4 });
  const t2 = s2.time;
  assert.match(runActivity(s2, lix).text, /Damião/);
  assert.equal(s2.time, t2);
  // Papelão da feira: só depois que a feira fecha
  const caixas = poi('santaTeresa', 'caixas-feira');
  const { s: s3 } = setup(10);
  assert.match(runActivity(s3, caixas).text, /montada/);
  at(s3, 15);
  const r3 = runActivity(s3, caixas);
  assert.equal(r3.event, 'work', r3.text);
  assert.ok(count(s3.inventory, 'papelao') >= 1);
});

test('Catar na Lapa: de manhã, depois da noite dos bares, rende mais; mesma semente, mesmo resultado', () => {
  const rua = poi('lapa', 'lixeira-rua');
  const run = (h, seed) => { const s = createState(seed); initNpcState(s, ALL_NPCS); at(s, h); runActivity(s, rua); return count(s.inventory, 'latinha'); };
  let manha = 0, tarde = 0;
  for (let seed = 1; seed <= 20; seed++) { manha += run(7, seed); tarde += run(16, seed); }
  assert.ok(manha > tarde, `${manha} > ${tarde}`);
  assert.equal(run(7, 5), run(7, 5));
});

test('Latinhas viram comida nas trocas (Jorge e Damião); mochila cheia não perde item', () => {
  const s = createState(3);
  initNpcState(s, ALL_NPCS);
  addItem(s.inventory, 'latinha', 6);
  const jorge = LAPA_NPCS.find((p) => p.id === 'jorge');
  const o = offersFor(jorge, 'neutro').find((x) => x.give.latinha);
  assert.equal(doTrade(s, o).ok, true);
  assert.equal(count(s.inventory, 'lata_feijao'), 1);
  const damiao = ST_NPCS.find((p) => p.id === 'damiao');
  assert.equal(offersFor(damiao, 'amigo').find((x) => x.give.latinha).give.latinha, 3);
  // mochila cheia: catar não some com nada
  const f = createState(4); initNpcState(f, ALL_NPCS); at(f, 7);
  while (f.inventory.items.length < f.inventory.slots) addItem(f.inventory, 'curativo', 3);
  const before = JSON.stringify(f.inventory), t0 = f.time;
  assert.match(runActivity(f, poi('lapa', 'lixeira-rua')).text, /Mochila cheia/);
  assert.equal(JSON.stringify(f.inventory), before);
  assert.equal(f.time, t0, 'recusa não gasta tempo');
});

test('Receitas novas: curativo de pano e suco de manga (a garrafa volta)', () => {
  assert.ok(RECIPES.length >= 4);
  const s = createState(5);
  addItem(s.inventory, 'pano', 1); addItem(s.inventory, 'garrafa_agua', 2); addItem(s.inventory, 'manga', 1);
  assert.equal(craft(s, 'curativo_pano').ok, true);
  assert.equal(count(s.inventory, 'curativo'), 1);
  assert.equal(count(s.inventory, 'garrafa_vazia'), 1, 'a garrafa volta vazia');
  assert.equal(craft(s, 'suco_manga').ok, true);
  assert.equal(count(s.inventory, 'suco_manga'), 1);
  assert.equal(count(s.inventory, 'garrafa_agua'), 0);
  const u = perform({ kind: 'poi', type: 'atividade', act: 'nada' }, s);   // atividade desconhecida não faz nada
  assert.equal(u.text, '');
});

test('Estado das atividades sobrevive a salvar e carregar', () => {
  const mem = new Map();
  const storage = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) };
  const { s } = setup(9);
  s.world.permissoes.feira = true;
  runActivity(s, poi('santaTeresa', 'banca-neide'));
  assert.equal(writeSave(makeSave(s, { x: 0, y: 2, z: 0, yaw: 0 }), storage).ok, true);
  const back = readSave(storage).data.state;
  assert.deepEqual(back.world.atividades, s.world.atividades);
  assert.match(runActivity(back, poi('santaTeresa', 'banca-neide')).text, /Já me ajudou/);
});
