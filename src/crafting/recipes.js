import { ITEMS, lower } from '../inventory/items.js';
import { count, addItem, removeItem, room } from '../inventory/inventory.js';

// Receitas simples e coerentes com o que se acha na rua.
export const RECIPES = [
  { id: 'cama_papelao', name: 'Cama de papelão', needs: { papelao: 2 }, gives: 'cama_papelao',
    desc: 'Dois papelões abertos no chão. Dormir fora do abrigo descansa mais.' },
  { id: 'agasalho', name: 'Agasalho improvisado', needs: { pano: 1, papelao: 1 }, gives: 'agasalho',
    desc: 'Pano por dentro, papelão por fora. Ajuda a dormir na rua.' },
  // Etapa 10.4. `returns`: o que sobra (a garrafa volta vazia).
  { id: 'curativo_pano', name: 'Curativo de pano', needs: { pano: 1, garrafa_agua: 1 }, gives: 'curativo', returns: { garrafa_vazia: 1 },
    desc: 'Lavar o machucado com água e enrolar no pano limpo. A garrafa fica com você.' },
  { id: 'suco_manga', name: 'Suco de manga', needs: { manga: 1, garrafa_agua: 1 }, gives: 'suco_manga',
    desc: 'Manga amassada dentro da garrafa d\'água. Ocupa um espaço só na mochila; a garrafa volta quando você beber.' },
];

export function canCraft(state, r) {
  if (count(state.inventory, r.gives) >= ITEMS[r.gives].stack) return { ok: false, why: 'Você já tem um.' };
  for (const [id, q] of Object.entries(r.needs)) {
    if (count(state.inventory, id) < q) return { ok: false, why: `Falta ${lower(id)}.` };
  }
  return { ok: true };
}

export function craft(state, recipeId) {
  const r = RECIPES.find((x) => x.id === recipeId);
  const chk = canCraft(state, r);
  if (!chk.ok) return { ok: false, text: chk.why };
  for (const [id, q] of Object.entries(r.needs)) removeItem(state.inventory, id, q);
  const back = Object.entries(r.returns || {}).filter(([, q]) => q > 0);
  if (room(state.inventory, r.gives) < 1 || back.some(([id, q]) => room(state.inventory, id) < q + (id === r.gives ? 1 : 0))) {
    for (const [id, q] of Object.entries(r.needs)) addItem(state.inventory, id, q); // desfaz
    return { ok: false, text: 'Mochila cheia.' };
  }
  addItem(state.inventory, r.gives, 1);
  for (const [id, q] of back) addItem(state.inventory, id, q);
  return { ok: true, text: `Fez: ${r.name.toLowerCase()}.` };
}
