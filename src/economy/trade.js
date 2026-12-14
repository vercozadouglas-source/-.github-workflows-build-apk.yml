import { ITEMS, lower, qty } from '../inventory/items.js';
import { count, addItem, removeItem, room } from '../inventory/inventory.js';
import { dayOf } from '../core/clock.js';
import { TRADE_PER_DAY } from './config.js';

// Trocas diretas item por item. Com confiança "amigo", algumas ofertas pedem menos.
// 11.5: cada troca tem estoque por dia (o.perDay, padrão TRADE_PER_DAY; amigo: o.perDayAmigo). Guardado em rel.flags['troca'+i].
export function offersFor(profile, bandName) {
  if (!profile.trades || (profile.tradeMin === 'neutro' && bandName === 'desconfiado')) return [];
  return profile.trades.map((o, i) => ({ ...o, i, give: (bandName === 'amigo' && o.amigo) || o.give,
    perDay: (bandName === 'amigo' && o.perDayAmigo) || o.perDay || TRADE_PER_DAY }));
}

/** Quantas trocas desta oferta ainda dá para fazer hoje. flags = rel.flags da pessoa. */
export function tradesLeft(offer, flags, now) {
  const k = 'troca' + offer.i, d = dayOf(now);
  return offer.perDay - (flags?.[k]?.d === d ? flags[k].n : 0);
}
function markTrade(offer, flags, now) {
  const k = 'troca' + offer.i, d = dayOf(now);
  flags[k] = { d, n: (flags[k]?.d === d ? flags[k].n : 0) + 1 };
}

export const describe = (bag) => Object.entries(bag).map(([id, q]) => qty(id, q)).join(' + ');

export function canTrade(state, offer, flags) {
  if (flags && tradesLeft(offer, flags, state.time) <= 0) return { ok: false, why: 'Por hoje não tem mais.', stock: true };
  for (const [id, q] of Object.entries(offer.give)) if (count(state.inventory, id) < q) return { ok: false, why: `Falta ${lower(id)}.` };
  return { ok: true };
}

export function doTrade(state, offer, flags) {
  const c = canTrade(state, offer, flags);
  if (!c.ok) return { ok: false, text: c.why };
  for (const [id, q] of Object.entries(offer.give)) removeItem(state.inventory, id, q);
  for (const [id, q] of Object.entries(offer.get)) {
    if (room(state.inventory, id) < q) {
      for (const [gid, gq] of Object.entries(offer.give)) addItem(state.inventory, gid, gq);
      return { ok: false, text: 'Mochila cheia.' };
    }
    addItem(state.inventory, id, q);
  }
  if (flags) markTrade(offer, flags, state.time);
  return { ok: true, text: `Trocou ${describe(offer.give)} por ${describe(offer.get)}.` };
}

export { ITEMS };
