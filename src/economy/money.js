import { BUYER, SHOPS } from './config.js';
import { ITEMS, qty, lower } from '../inventory/items.js';
import { count, addItem, removeItem, room } from '../inventory/inventory.js';
import { dayOf, hourOf } from '../core/clock.js';

// Dinheiro (11.5). state.money em centavos; save antigo sem o campo vale 0 (criado na primeira mudança).

export const moneyOf = (state) => state.money ?? 0;
export function addMoney(state, cents) { state.money = moneyOf(state) + cents; return state.money; }

/** 210 → "R$ 2,10" */
export const fmtMoney = (c) => `R$ ${Math.floor(c / 100)},${String(Math.abs(c) % 100).padStart(2, '0')}`;

/** Quanto já foi vendido hoje de cada material (zera a cada dia). */
function soldToday(state) {
  const d = dayOf(state.time), v = (state.world.vendas ||= { dia: d });
  if (v.dia !== d) { for (const k of Object.keys(v)) delete v[k]; v.dia = d; }
  return v;
}

/** Preço de vender `n` unidades agora, dado o que já foi vendido hoje. { cents, accepted } */
export function quote(state, id, n) {
  const p = BUYER.prices[id];
  if (!p) return { cents: 0, accepted: 0 };
  let sold = soldToday(state)[id] || 0, cents = 0, accepted = 0;
  for (let i = 0; i < n; i++, sold++) {
    if (sold < p.full) cents += p.price;
    else if (sold < p.full + p.half) cents += Math.floor(p.price / 2);
    else break;
    accepted++;
  }
  return { cents, accepted };
}

export const buyerOpen = (state) => { const h = hourOf(state.time); return h >= BUYER.open && h < BUYER.close; };

/** Vende tudo o que o comprador aceita hoje. Retorna { text, cents }. */
export function sellAll(state) {
  if (!buyerOpen(state)) return { text: `O ferro-velho está fechado. Abre às ${BUYER.open}h e fecha às ${BUYER.close}h.`, cents: 0 };
  const parts = [], refused = [];
  let total = 0;
  for (const id of Object.keys(BUYER.prices)) {
    const have = count(state.inventory, id);
    if (!have) continue;
    const q = quote(state, id, have);
    if (q.accepted) {
      removeItem(state.inventory, id, q.accepted);
      soldToday(state)[id] = (soldToday(state)[id] || 0) + q.accepted;
      total += q.cents; parts.push(qty(id, q.accepted));
    }
    if (q.accepted < have) refused.push(lower(id));
  }
  if (!parts.length && !refused.length) return { text: 'Você não tem nada que o ferro-velho compre: latinha, garrafa PET ou papelão.', cents: 0 };
  if (!parts.length) return { text: `"Hoje não pego mais ${refused.join(' nem ')}. Volta amanhã."`, cents: 0 };
  addMoney(state, total);
  const more = refused.length ? ` "${refused.join(' e ')} hoje não pego mais."` : '';
  return { text: `Vendeu ${parts.join(', ')} por ${fmtMoney(total)}. Você tem ${fmtMoney(moneyOf(state))}.${more}`, cents: total };
}

/** Itens à venda com uma pessoa, com o estado de cada um. flags = rel.flags da pessoa (guarda quanto já vendeu hoje). */
export function shopOffers(profileId, state, flags) {
  const d = dayOf(state.time);
  return (SHOPS[profileId] || []).map((o, i) => {
    const k = 'venda' + i, left = o.perDay - (flags[k]?.d === d ? flags[k].n : 0);
    let why = '';
    if (left <= 0) why = 'Acabou por hoje';
    else if (moneyOf(state) < o.price) why = 'Falta dinheiro';
    else if (room(state.inventory, o.item) < 1) why = 'Mochila cheia';
    return { ...o, i, left, why };
  });
}

/** Compra 1 unidade. Retorna { ok, text }. */
export function buy(profileId, state, flags, i) {
  const o = shopOffers(profileId, state, flags)[i];
  if (!o) return { ok: false, text: '' };
  if (o.why) return { ok: false, text: o.why + '.' };
  const d = dayOf(state.time), k = 'venda' + i;
  addMoney(state, -o.price);
  addItem(state.inventory, o.item, 1);
  flags[k] = { d, n: (flags[k]?.d === d ? flags[k].n : 0) + 1 };
  return { ok: true, text: `Comprou ${lower(o.item)} por ${fmtMoney(o.price)}. Sobrou ${fmtMoney(moneyOf(state))}.` };
}

export { ITEMS };
