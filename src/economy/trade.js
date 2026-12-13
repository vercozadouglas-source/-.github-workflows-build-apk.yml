import { ITEMS, lower } from '../inventory/items.js';
import { count, addItem, removeItem, room } from '../inventory/inventory.js';

// Trocas diretas item por item. Com confiança "amigo", algumas ofertas pedem menos.
export function offersFor(profile, bandName) {
  if (!profile.trades || (profile.tradeMin === 'neutro' && bandName === 'desconfiado')) return [];
  return profile.trades.map((o) => ({ ...o, give: (bandName === 'amigo' && o.amigo) || o.give }));
}

export const describe = (bag) => Object.entries(bag).map(([id, q]) => `${q} ${lower(id)}`).join(' + ');

export function canTrade(state, offer) {
  for (const [id, q] of Object.entries(offer.give)) if (count(state.inventory, id) < q) return { ok: false, why: `Falta ${lower(id)}.` };
  return { ok: true };
}

export function doTrade(state, offer) {
  const c = canTrade(state, offer);
  if (!c.ok) return { ok: false, text: c.why };
  for (const [id, q] of Object.entries(offer.give)) removeItem(state.inventory, id, q);
  for (const [id, q] of Object.entries(offer.get)) {
    if (room(state.inventory, id) < q) {
      for (const [gid, gq] of Object.entries(offer.give)) addItem(state.inventory, gid, gq);
      return { ok: false, text: 'Mochila cheia.' };
    }
    addItem(state.inventory, id, q);
  }
  return { ok: true, text: `Trocou ${describe(offer.give)} por ${describe(offer.get)}.` };
}

export { ITEMS };
