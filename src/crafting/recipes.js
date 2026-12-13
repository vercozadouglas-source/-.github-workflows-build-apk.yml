import { ITEMS } from '../inventory/items.js';
import { count, addItem, removeItem, room } from '../inventory/inventory.js';

// Receitas simples e coerentes com o que se acha na rua.
export const RECIPES = [
  { id: 'cama_papelao', name: 'Cama de papelão', needs: { papelao: 2 }, gives: 'cama_papelao',
    desc: 'Dois papelões abertos no chão. Dormir fora do abrigo descansa mais.' },
  { id: 'agasalho', name: 'Agasalho improvisado', needs: { pano: 1, papelao: 1 }, gives: 'agasalho',
    desc: 'Pano por dentro, papelão por fora. Ajuda a dormir na rua.' },
];

export function canCraft(state, r) {
  if (count(state.inventory, r.gives) >= ITEMS[r.gives].stack) return { ok: false, why: 'Você já tem um.' };
  for (const [id, q] of Object.entries(r.needs)) {
    if (count(state.inventory, id) < q) return { ok: false, why: `Falta ${ITEMS[id].name.toLowerCase()}.` };
  }
  return { ok: true };
}

export function craft(state, recipeId) {
  const r = RECIPES.find((x) => x.id === recipeId);
  const chk = canCraft(state, r);
  if (!chk.ok) return { ok: false, text: chk.why };
  for (const [id, q] of Object.entries(r.needs)) removeItem(state.inventory, id, q);
  if (room(state.inventory, r.gives) < 1 || !addItem(state.inventory, r.gives, 1)) {
    for (const [id, q] of Object.entries(r.needs)) addItem(state.inventory, id, q); // desfaz
    return { ok: false, text: 'Mochila cheia.' };
  }
  return { ok: true, text: `Fez: ${r.name.toLowerCase()}.` };
}
