import { ITEMS, lower } from './items.js';
import { preUso, aplicarUso } from '../needs/substances.js';

// Inventário por espaços (slots); itens iguais empilham até `stack`.
export function count(inv, id) {
  return inv.items.reduce((s, it) => s + (it.id === id ? it.qty : 0), 0);
}

/** Quantos cabem de um item agora. */
export function room(inv, id) {
  const max = ITEMS[id].stack;
  let r = 0;
  for (const it of inv.items) if (it.id === id) r += max - it.qty;
  return r + (inv.slots - inv.items.length) * max;
}

/** Adiciona até `qty`; devolve quantos entraram. */
export function addItem(inv, id, qty = 1) {
  if (!ITEMS[id]) throw new Error('item desconhecido: ' + id);
  const max = ITEMS[id].stack;
  let left = qty;
  for (const it of inv.items) {
    if (it.id !== id || left <= 0) continue;
    const put = Math.min(max - it.qty, left);
    it.qty += put; left -= put;
  }
  while (left > 0 && inv.items.length < inv.slots) {
    const put = Math.min(max, left);
    inv.items.push({ id, qty: put }); left -= put;
  }
  return qty - left;
}

/** Remove até `qty` (das pilhas do fim para o começo); devolve quantos saíram. */
export function removeItem(inv, id, qty = 1) {
  let left = qty;
  for (let i = inv.items.length - 1; i >= 0 && left > 0; i--) {
    const it = inv.items[i];
    if (it.id !== id) continue;
    const take = Math.min(it.qty, left);
    it.qty -= take; left -= take;
    if (it.qty === 0) inv.items.splice(i, 1);
  }
  return qty - left;
}

const clamp = (v) => (v < 0 ? 0 : v > 100 ? 100 : v);

/** Usa um item: aplica efeitos e devolve { ok, text }. */
export function useItem(state, id) {
  const def = ITEMS[id];
  if (!def?.use) return { ok: false, text: `${def?.name || id} não se usa assim.` };
  if (count(state.inventory, id) < 1) return { ok: false, text: 'Você não tem isso.' };
  const aviso = preUso(state, id);   // 11.7a: dose perigosa pede para usar de novo, de propósito
  if (aviso) return { ok: false, text: aviso };
  removeItem(state.inventory, id, 1);
  const parts = [];
  for (const [k, v] of Object.entries(def.use)) {
    state.needs[k] = clamp(state.needs[k] + v);
    parts.push(`${LABEL[k]} ${v > 0 ? '+' : '−'}${Math.abs(v)}`);
  }
  if (def.becomes) addItem(state.inventory, def.becomes, 1);
  const extra = ['cigarro', 'baseado', 'papelote'].includes(id) ? ' ' + aplicarUso(state, id) : '';   // 11.7a: saúde, dependência, ondas
  return { ok: true, text: `${def.verb === 'Comer' ? 'Comeu' : def.verb === 'Beber' ? 'Bebeu' : def.verb === 'Fumar' ? 'Fumou' : def.verb === 'Cheirar' ? 'Cheirou' : 'Usou'}: ${lower(id)}${parts.length ? ` (${parts.join(', ')})` : ''}.${extra}` };
}

export function discardItem(state, id) {
  if (ITEMS[id]?.quest) return { ok: false, text: 'Isso não é seu para jogar fora.' };
  return removeItem(state.inventory, id, 1) ? { ok: true, text: `Descartou: ${lower(id)}.` } : { ok: false, text: 'Você não tem isso.' };
}

export const LABEL = { sede: 'sede', fome: 'fome', energia: 'energia', saude: 'saúde' };
