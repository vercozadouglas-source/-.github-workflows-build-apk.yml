import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createState } from '../src/core/state.js';
import { passTime } from '../src/core/survival.js';
import { tickNeeds } from '../src/needs/needs.js';
import { REGIONS } from '../src/world/regions.js';
import { ITEMS } from '../src/inventory/items.js';
import { count, useItem, removeItem } from '../src/inventory/inventory.js';
import { createInteractables, perform } from '../src/interaction/interaction.js';
import { runActivity } from '../src/activities/activities.js';
import { offersFor, doTrade } from '../src/economy/trade.js';
import { buy, moneyOf, sellAll } from '../src/economy/money.js';
import { createRelationship } from '../src/npc/relationship.js';
import { ALL_NPCS } from '../src/npc/index.js';
import { NEEDS, RULES } from '../src/needs/config.js';
import { hourOf, dayOf } from '../src/core/clock.js';

// 11.5c: simulações de vários dias com os módulos reais (coleta, lixeiras, trocas com estoque, venda, compra, necessidades).
// Não anda pelo mapa: supõe que a pessoa chega em todo lugar (pior caso para "farming").
const P = Object.fromEntries(ALL_NPCS.map((p) => [p.id, p]));
const DAILY = NEEDS.fome.decay * 16 + NEEDS.fome.decay * RULES.sleepDecayMult * 8;
const LAPA = REGIONS.lapa;
const PICKUPS = LAPA.pickups.filter((p) => p.respawnH < 1000);
const fomeOf = (id) => ITEMS[id]?.use?.fome > 0 ? ITEMS[id].use.fome : 0;

function setup(seed) {
  const s = createState(seed);
  s.npcs = Object.fromEntries(ALL_NPCS.map((p) => [p.id, { rel: createRelationship() }]));
  return s;
}

/** Passa a noite: dorme das 0h às 8h no abrigo (o mesmo para os dois jogadores). */
function sleepNight(s) {
  for (let i = 0; i < 8; i++) { tickNeeds(s, 1, { resting: 'dormindo', place: 'abrigo' }); s.time += 60; }
}

/** Come o que tiver, do que mata mais fome para o que mata menos, enquanto a fome estiver abaixo de `below`. */
function eat(s, below) {
  const foods = Object.keys(ITEMS).filter(fomeOf).sort((a, b) => fomeOf(b) - fomeOf(a));
  for (const id of foods) while (s.needs.fome < below && count(s.inventory, id)) useItem(s, id);
}

test('11.5c: farming ganancioso por 7 dias na Lapa: ganho por dia com teto, comida grátis+troca ≤ 2,5× o consumo', () => {
  const s = setup(7);
  const items = createInteractables([], PICKUPS);
  const lixeiras = LAPA.pois.filter((p) => p.act === 'catar');
  const log = [];
  s.time = 8 * 60;                                       // dia 1, 8h
  for (let d = 1; d <= 7; d++) {
    const day = { dia: d, ganho: 0, fomeGratis: 0, fomeComprada: 0 };
    while (dayOf(s.time) === d && hourOf(s.time) >= 8) {
      // Pega tudo o que está no chão (comida conta como grátis)
      for (const t of items) {
        const before = count(s.inventory, t.item);
        const r = perform(t, s);
        if (r.event === 'pickup' && count(s.inventory, t.item) > before) day.fomeGratis += fomeOf(t.item);
      }
      // Lixeiras (passam 20 min cada)
      for (const t of lixeiras) if (s.needs.energia > 25) runActivity(s, t);
      // Trocas com estoque: recicláveis viram comida (conta como grátis/troca)
      for (const id of ['cida', 'jorge']) {
        for (const o of offersFor(P[id], 'neutro')) {
          if (Object.keys(o.give).some((g) => fomeOf(g))) continue;     // não troca comida por comida
          const r = doTrade(s, o, s.npcs[id].rel.flags);
          if (r.ok) for (const [it, q] of Object.entries(o.get)) day.fomeGratis += fomeOf(it) * q;
        }
      }
      // Vende o resto
      const v = sellAll(s); day.ganho += v.cents;
      // Compra pão se estiver com fome e tiver dinheiro
      while (s.needs.fome < 60 && buy('cida', s, s.npcs.cida.rel.flags, 0).ok) { day.fomeComprada += 25; eat(s, 100); }
      eat(s, 70);
      // Ganancioso não deixa a mochila travar: fica com no máximo 5 de cada comida e 1 pano/curativo, joga o resto fora
      for (const id of Object.keys(ITEMS)) {
        const keep = fomeOf(id) ? 5 : id === 'pano' || id === 'curativo' ? 1 : Infinity;
        const extra = count(s.inventory, id) - keep;
        if (extra > 0) removeItem(s.inventory, id, extra);
      }
      s.needs.sede = 100;                                // bebedouro sempre perto
      passTime(s, 60);
      if (hourOf(s.time) < 8) break;                     // passou da meia-noite
    }
    log.push(day);
    sleepNight(s);
    if (hourOf(s.time) < 8) s.time = (dayOf(s.time) - 1) * 1440 + 8 * 60;
  }
  const maxGanho = Math.max(...log.map((d) => d.ganho));
  const maxComida = Math.max(...log.map((d) => d.fomeGratis));
  console.log('farming 7 dias:', log.map((d) => `d${d.dia} R$${(d.ganho / 100).toFixed(2)} grátis ${d.fomeGratis} comprada ${d.fomeComprada}`).join(' | '),
    `| saldo final R$${(moneyOf(s) / 100).toFixed(2)} | saúde ${s.needs.saude.toFixed(0)}`);
  assert.ok(maxGanho <= 650, `ganho máximo num dia: ${maxGanho} centavos`);
  assert.ok(maxComida <= 2.5 * DAILY, `comida grátis+troca num dia: ${maxComida} (limite ${(2.5 * DAILY).toFixed(0)})`);
  assert.ok(log[6].ganho <= log[1].ganho + 60, 'o ganho diário não cresce com os dias (sem inflação)');
  assert.ok(s.needs.saude > 0);
});

/** Jogador honesto: chão 3×/dia + 3 h de catação. `comeAbaixo` = fome em que a pessoa come (proativa 50; reativa, só depois do aviso, 35). */
function honesto(comeAbaixo) {
  const s = setup(11);
  const food = createInteractables([], PICKUPS.filter((p) => fomeOf(p.item)));
  const recyc = createInteractables([], PICKUPS.filter((p) => !fomeOf(p.item)));
  const lixeiras = LAPA.pois.filter((p) => p.act === 'catar');
  let horasAviso = 0, minFome = 100;
  s.time = 8 * 60;
  for (let d = 1; d <= 5; d++) {
    for (let h = 8; h < 24; h++) {
      const hh = hourOf(s.time);
      // Passa nos lugares de comida três vezes por dia
      if ([8, 14, 20].includes(Math.floor(hh))) for (const t of food) perform(t, s);
      // 9h às 12h: catação (lixeiras + recicláveis do chão), venda e um pão se der
      if (hh >= 9 && hh < 12) {
        for (const t of recyc) perform(t, s);
        for (const t of lixeiras) if (s.needs.energia > 25) runActivity(s, t);
        sellAll(s);
        if (s.needs.fome < 60) buy('cida', s, s.npcs.cida.rel.flags, 0);
      }
      eat(s, comeAbaixo);
      s.needs.sede = Math.max(s.needs.sede, 60);
      if (s.needs.fome < NEEDS.fome.warn) horasAviso++;
      minFome = Math.min(minFome, s.needs.fome);
      passTime(s, 60);
    }
    sleepNight(s);
    s.time = d * 1440 + 8 * 60;
  }
  console.log(`honesto (come abaixo de ${comeAbaixo}) 5 dias: saúde ${s.needs.saude.toFixed(0)} · fome mínima ${minFome.toFixed(0)} · horas com fome em aviso ${horasAviso} · saldo R$${(moneyOf(s) / 100).toFixed(2)}`);
  return { s, minFome, horasAviso };
}

test('11.5c: honesto PROATIVO (come aos 50): vive 5 dias e nunca chega ao aviso (a comida do chão dá folga)', () => {
  const { s, minFome } = honesto(50);
  assert.ok(s.needs.saude > 50, 'vive bem');
  assert.ok(minFome >= NEEDS.fome.warn, `mínima ${minFome}`);
});

test('11.5c: honesto REATIVO (só come depois do aviso): passa pelo aviso e nunca chega ao crítico', () => {
  const { s, minFome, horasAviso } = honesto(35);
  assert.ok(s.needs.saude > 50, 'vive bem');
  assert.ok(horasAviso >= 1, `a fome aperta pelo menos uma vez (${horasAviso} h em aviso)`);
  assert.ok(minFome > NEEDS.fome.crit, `nunca chega ao crítico (mínima ${minFome})`);
});
