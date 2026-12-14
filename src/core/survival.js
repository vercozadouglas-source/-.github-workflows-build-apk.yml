import { TIME } from './clock.js';
import { tickNeeds, levels, alertsFor, explainHealthLoss } from '../needs/needs.js';
import { addItem } from '../inventory/inventory.js';

// Liga relógio, necessidades, avisos e desmaio. Sem renderização: testável no Node.
export function createSurvival(state) {
  let prev = levels(state);
  return {
    /** realDt em segundos. ctx: { running, resting }. Retorna { alerts, causes, fainted }. */
    update(realDt, ctx = {}) {
      const minutes = realDt * TIME.rate;
      state.time += minutes;
      const causes = tickNeeds(state, minutes / 60, ctx);
      const now = levels(state);
      const alerts = alertsFor(prev, now, causes);
      prev = now;
      return { alerts, causes, fainted: state.needs.saude <= 0 };
    },
    /** Depois de dormir/usar item, recomeça a comparação de níveis a partir do estado atual. */
    resync() { prev = levels(state); },
  };
}

/** Desmaio: não é morte. O tempo passa, a pessoa acorda na área de descanso com o mínimo para seguir. */
export function faint(state) {
  const why = explainHealthLoss(state);
  state.time += 8 * 60;
  const n = state.needs;
  n.sede = Math.max(n.sede, 25);
  n.fome = Math.max(n.fome, 25);
  n.energia = 45;
  n.saude = 30;
  state.health.causes = {};
  state.stats.desmaios++;
  const gotWater = addItem(state.inventory, 'garrafa_agua', 1) > 0;
  return { why, gotWater, hours: 8 };
}

/** Viagem entre regiões: de ônibus o tempo passa sentado; a pé ('a_pe'), andando. Fome e sede caem como no resto do jogo. */
export function travel(state, minutes, mode = 'onibus') {
  passTime(state, minutes, mode === 'a_pe' ? {} : { resting: 'sentado' });
}

/** Tempo que passa fazendo algo (viagem, atividade): necessidades em passos de 15 min. ctx como em tickNeeds (padrão: em pé, ativo). */
export function passTime(state, minutes, ctx = {}) {
  for (let left = minutes; left > 0; left -= 15) {
    const m = Math.min(15, left);
    tickNeeds(state, m / 60, ctx);
    state.time += m;
  }
}

// Itens no mundo: disponível se não houver horário de reaparecimento no futuro.
export const pickupAvailable = (state, id) => !(state.world.pickups[id] > state.time);
// 11.10: quando e onde volta (janela, cota da zona, lugares alternativos) em src/world/respawn.js.
export { markTaken } from '../world/respawn.js';
