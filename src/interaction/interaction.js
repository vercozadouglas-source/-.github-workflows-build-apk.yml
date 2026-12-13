import { ITEMS, lower } from '../inventory/items.js';
import { addItem, count, room } from '../inventory/inventory.js';
import { pickupAvailable, markTaken } from '../core/survival.js';
import { runActivity } from '../activities/activities.js';
import { sellAll } from '../economy/money.js';
import { spotOf } from '../world/respawn.js';

const REACH = 1.8;        // alcance (m)
const NEAR = 0.9;         // perto assim, não precisa estar olhando
const FACING = 0.45;      // cosseno mínimo entre o olhar e o objeto

/** Junta pontos de interesse (bebedouro, bancos, abrigos...) e itens coletáveis numa lista só. */
export function createInteractables(pois, pickups) {
  return [
    ...pois.filter((p) => ACTIONS[p.type]).map((p) => ({ kind: 'poi', ...p })),
    ...pickups.map((p) => ({ kind: 'pickup', type: 'item', ...p })),
  ];
}

/** Alvo mais próximo à frente do jogador, ou null. */
export function findTarget(list, state, pos, yaw) {
  const fx = -Math.sin(yaw), fz = -Math.cos(yaw);
  let best = null, bestD = Infinity;
  for (let t of list) {
    if (t.kind === 'pickup') {
      if (!pickupAvailable(state, t.id)) continue;
      if (t.spots) t = { ...t, ...spotOf(state, t) };          // 11.10: o item pode ter voltado em outro lugar
    }
    const dx = t.x - pos.x, dz = t.z - pos.z;
    const d = Math.hypot(dx, dz);
    if (d > REACH || Math.abs((t.y ?? pos.y) - pos.y) > 1.6) continue;
    if (d > NEAR && (dx * fx + dz * fz) / d < FACING) continue;
    const score = t.kind === 'pickup' ? d - 0.4 : d;   // item em cima de um banco: pegar vem antes de sentar
    if (score < bestD) { best = t; bestD = score; }
  }
  return best;
}

export function actionLabel(t) {
  if (t.kind === 'pickup') return 'Pegar ' + lower(t.item);
  return t.label || ACTIONS[t.type].label;
}

/** Executa a ação. Retorna { text, event? ('sit' | 'sleep' | 'pickup' | 'travel'), sheltered? }. */
export function perform(t, state) {
  if (t.kind === 'pickup') {
    if (!pickupAvailable(state, t.id)) return { text: '' };
    if (room(state.inventory, t.item) < 1) return { text: 'Mochila cheia. Descarte ou use algo antes.' };
    addItem(state.inventory, t.item, 1);
    markTaken(state, t);
    return { text: `Pegou: ${lower(t.item)}.`, event: 'pickup' };
  }
  return ACTIONS[t.type].run(state, t);
}

const ACTIONS = {
  agua: {
    label: 'Beber',
    run(state) {
      state.needs.sede = Math.min(100, state.needs.sede + 40);
      const empty = count(state.inventory, 'garrafa_vazia');
      if (empty) {
        // enche todas as garrafas vazias
        const inv = state.inventory;
        for (const it of inv.items) if (it.id === 'garrafa_vazia') it.id = 'garrafa_agua';
        // reagrupa pilhas iguais que agora podem ter ficado separadas
        merge(inv);
        return { text: `Bebeu água (sede +40) e encheu ${empty} garrafa${empty > 1 ? 's' : ''}.` };
      }
      return { text: 'Bebeu água (sede +40).' };
    },
  },
  assento: { label: 'Sentar', run: () => ({ text: 'Sentou. Mexa o joystick para levantar.', event: 'sit' }) },
  abrigo: { label: 'Dormir', run: () => ({ text: '', event: 'sleep', sheltered: true }) },
  descanso: { label: 'Dormir', run: () => ({ text: '', event: 'sleep', sheltered: true }) },
  // Portal para outra região (ponto de ônibus): a viagem em si fica no gameplay.
  portal: { label: 'Viajar', run: () => ({ text: '', event: 'travel' }) },
  // Atividade (etapa 10.4): ajudar na feira, catar latinha. Regras em src/activities/activities.js.
  atividade: { label: 'Ajudar', run: (state, t) => runActivity(state, t) },
  // 11.4: canto onde outra pessoa dorme. Dá para olhar; pegar não (furto é assunto do 11.7/11.8).
  alheio: { label: 'Olhar', run: (state, t) => ({ text: t.text || 'São as coisas de alguém. Melhor não mexer.' }) },
  // 11.5: ferro-velho (compra latinha, garrafa PET e papelão; preços e limites em src/economy/config.js).
  venda: { label: 'Vender recicláveis', run: (state) => { const r = sellAll(state); return { text: r.text, event: r.cents ? 'sell' : undefined }; } },
  vista: { label: 'Parar e olhar', run: () => ({ text: 'Daqui de cima, a cidade parece outra. Por um instante, tudo desacelera.' }) },
};

function merge(inv) {
  const out = [];
  for (const it of inv.items) {
    const max = ITEMS[it.id].stack;
    let left = it.qty;
    for (const o of out) {
      if (o.id !== it.id || left <= 0) continue;
      const put = Math.min(max - o.qty, left); o.qty += put; left -= put;
    }
    if (left > 0) out.push({ id: it.id, qty: left });
  }
  inv.items = out;
}
