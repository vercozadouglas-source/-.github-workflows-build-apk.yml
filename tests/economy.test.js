import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createState } from '../src/core/state.js';
import { addItem, count } from '../src/inventory/inventory.js';
import { ITEMS } from '../src/inventory/items.js';
import { BUYER, SHOPS } from '../src/economy/config.js';
import { fmtMoney, moneyOf, quote, sellAll, shopOffers, buy } from '../src/economy/money.js';
import { offersFor, canTrade, doTrade, tradesLeft } from '../src/economy/trade.js';
import { createRelationship } from '../src/npc/relationship.js';
import { makeSave, validate } from '../src/save/save.js';
import { REGIONS } from '../src/world/regions.js';
import { perDay as rate } from '../src/world/respawn.js';
import { NEEDS, RULES } from '../src/needs/config.js';
import { ALL_NPCS } from '../src/npc/index.js';
import { createInteractables, perform } from '../src/interaction/interaction.js';

// 11.5: dinheiro, venda de recicláveis, compras e estoque das trocas. Números em docs/ECONOMIA_11.5.md.
const P = Object.fromEntries(ALL_NPCS.map((p) => [p.id, p]));
const at = (day, h) => (day - 1) * 1440 + h * 60;
const st = (day = 2, h = 10) => { const s = createState(1); s.time = at(day, h); return s; };
const DAILY = NEEDS.fome.decay * 16 + NEEDS.fome.decay * RULES.sleepDecayMult * 8;   // ≈ 83

test('11.5: formato do dinheiro e estado novo com R$ 0,00', () => {
  assert.equal(fmtMoney(0), 'R$ 0,00');
  assert.equal(fmtMoney(210), 'R$ 2,10');
  assert.equal(fmtMoney(1005), 'R$ 10,05');
  assert.equal(moneyOf(createState()), 0);
  assert.equal(moneyOf({}), 0, 'save antigo sem o campo vale 0');
});

test('11.5: save com dinheiro passa na validação; save antigo sem dinheiro também; dinheiro estragado não', () => {
  const s = st(); s.money = 340;
  const spot = { x: 0, y: 0.15, z: 2, yaw: 0 };
  assert.equal(validate(makeSave(s, spot)), null);
  const old = makeSave(s, spot); delete old.state.money;
  assert.equal(validate(old), null);
  const bad = makeSave(s, spot); bad.state.money = 'muito';
  assert.equal(validate(bad), 'dinheiro inválido');
});

test('11.5: preço cai à metade depois da faixa cheia e para no limite do dia', () => {
  const s = st();
  const p = BUYER.prices.latinha;
  assert.deepEqual(quote(s, 'latinha', 1), { cents: p.price, accepted: 1 });
  const all = quote(s, 'latinha', 30);
  assert.equal(all.accepted, p.full + p.half);
  assert.equal(all.cents, p.full * p.price + p.half * Math.floor(p.price / 2));
  assert.equal(quote(s, 'pano', 3).accepted, 0, 'pano não se vende');
});

test('11.5: vender no ferro-velho: só no horário, paga, guarda o limite do dia e zera no dia seguinte', () => {
  const s = st(2, 7);
  addItem(s.inventory, 'latinha', 10); addItem(s.inventory, 'garrafa_vazia', 3); addItem(s.inventory, 'pano', 1);
  assert.match(sellAll(s).text, /fechado/);
  assert.equal(moneyOf(s), 0);
  s.time = at(2, 9);
  const r = sellAll(s);
  assert.equal(r.cents, 10 * 10 + 3 * 12);
  assert.equal(moneyOf(s), 136);
  assert.equal(count(s.inventory, 'latinha'), 0);
  assert.equal(count(s.inventory, 'pano'), 1, 'pano fica');
  addItem(s.inventory, 'latinha', 10); sellAll(s);                   // 2ª faixa: metade
  assert.equal(moneyOf(s), 136 + 10 * 5);
  addItem(s.inventory, 'latinha', 5);
  assert.match(sellAll(s).text, /não pego mais/);
  assert.equal(count(s.inventory, 'latinha'), 5, 'acima do limite: fica na mochila');
  s.time = at(3, 9);
  assert.equal(sellAll(s).cents, 5 * 10, 'dia novo: faixa cheia de novo');
});

test('11.5: o ponto do ferro-velho existe na Lapa e vende pela interação', () => {
  const poi = REGIONS.lapa.pois.find((p) => p.type === 'venda');
  assert.ok(poi && poi.sector === 'viaduto');
  const s = st(2, 10); addItem(s.inventory, 'papelao', 2);
  const [t] = createInteractables([poi], []);
  const r = perform(t, s);
  assert.equal(moneyOf(s), 40);
  assert.equal(r.event, 'sell');
});

test('11.5: comprar com a Cida: desconta, respeita o limite do dia e a falta de dinheiro', () => {
  const s = st(); const flags = {};
  assert.match(buy('cida', s, flags, 0).text, /Falta dinheiro/);
  s.money = 1000;
  const pao = SHOPS.cida[0];
  for (let i = 0; i < pao.perDay; i++) assert.ok(buy('cida', s, flags, 0).ok);
  assert.equal(count(s.inventory, 'pao'), pao.perDay);
  assert.equal(moneyOf(s), 1000 - pao.perDay * pao.price);
  assert.equal(shopOffers('cida', s, flags)[0].why, 'Acabou por hoje');
  s.time += 1440;
  assert.equal(shopOffers('cida', s, flags)[0].why, '', 'dia seguinte: tem pão de novo');
});

test('11.5: trocas têm estoque por dia (Cida 1, amiga 2; Jorge feijão 1; papelão 2)', () => {
  const s = st(); const rel = createRelationship();
  addItem(s.inventory, 'garrafa_vazia', 3); addItem(s.inventory, 'garrafa_vazia', 3);
  const [paoNeutro] = offersFor(P.cida, 'neutro');
  assert.equal(paoNeutro.perDay, 1);
  assert.ok(doTrade(s, paoNeutro, rel.flags).ok);
  const again = canTrade(s, paoNeutro, rel.flags);
  assert.ok(!again.ok && again.stock, 'segunda troca no mesmo dia: sem estoque');
  const [paoAmiga] = offersFor(P.cida, 'amigo');
  assert.equal(paoAmiga.perDay, 2);
  assert.equal(tradesLeft(paoAmiga, rel.flags, s.time), 1, 'amiga: ainda mais uma hoje');
  s.time += 1440;
  assert.ok(canTrade(s, paoNeutro, rel.flags).ok, 'dia seguinte: estoque volta');
  const feijao = offersFor(P.jorge, 'neutro').find((o) => o.get.lata_feijao);
  const papelao = offersFor(P.jorge, 'neutro').find((o) => o.get.papelao);
  assert.equal(feijao.perDay, 1);
  assert.equal(papelao.perDay, 2);
  for (const p of ALL_NPCS) for (const o of offersFor(p, 'amigo')) assert.ok(o.perDay >= 1 && o.perDay <= 2, `${p.id}: troca sem estoque`);
});

/** Máximo teórico de fome por dia na Lapa: chão + trocas que dão comida, no limite do estoque. */
function lapaFoodCeiling(bandName) {
  let f = 0;
  for (const p of REGIONS.lapa.pickups) {
    const v = ITEMS[p.item]?.use?.fome;
    if (v > 0 && p.respawnH < 1000) f += rate(p) * v;
  }
  for (const id of ['cida', 'jorge']) {
    for (const o of offersFor(P[id], bandName)) {
      for (const [it, q] of Object.entries(o.get)) {
        const v = ITEMS[it].use?.fome;
        // Troca comida por comida (manga → café) não cria comida nova; só conta o que vem de reciclável.
        const fromFood = Object.keys(o.give).some((g) => ITEMS[g].use?.fome > 0);
        if (v > 0 && !fromFood) f += q * v * o.perDay;
      }
    }
  }
  return f;
}

test('11.5: comida grátis ou por troca na Lapa ≤ 2,5× o consumo (era ≈ 5,4×)', () => {
  const r = lapaFoodCeiling('neutro') / DAILY;
  assert.ok(r <= 2.5, `neutro: ${r.toFixed(2)}×`);
  const ra = lapaFoodCeiling('amigo') / DAILY;
  assert.ok(ra <= 2.8, `amigo: ${ra.toFixed(2)}×`);
});

test('11.5: ganho máximo por dia no ferro-velho ≤ R$ 6,50 (todo reciclável da Lapa + lixeiras)', () => {
  const perDay = { latinha: 13, garrafa_vazia: 0, papelao: 0 };
  for (const p of REGIONS.lapa.pickups) if (perDay[p.item] !== undefined) perDay[p.item] += rate(p);
  perDay.garrafa_vazia += 2;   // lixeira do beco
  const s = st();
  let cents = 0;
  for (const [id, n] of Object.entries(perDay)) cents += quote(s, id, Math.floor(n)).cents;
  assert.ok(cents <= 650, `máximo: ${fmtMoney(cents)}`);
  assert.ok(cents >= 300, `mínimo razoável para valer a pena: ${fmtMoney(cents)}`);
});
