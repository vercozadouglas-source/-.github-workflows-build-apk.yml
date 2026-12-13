import { tickNeeds } from './needs.js';
import { count } from '../inventory/inventory.js';

export const PLACE_TEXT = { abrigo: 'num lugar abrigado', papelao: 'na cama de papelão', chao: 'no chão' };

/** Qualidade do lugar para dormir: abrigo > papelão (se tiver a cama) > chão. */
export function sleepPlace(state, sheltered) {
  if (sheltered) return 'abrigo';
  return count(state.inventory, 'cama_papelao') > 0 ? 'papelao' : 'chao';
}

/**
 * Dorme até a energia encher ou `maxHours` (mínimo 1 h). Avança o relógio.
 * Com `wakeWhenRested: false` (sono da noite) dorme as `maxHours` inteiras, até o amanhecer.
 * Retorna um resumo; a animação de tempo passando fica na interface.
 */
export function sleep(state, place, maxHours = 8, { wakeWhenRested = true } = {}) {
  const before = { ...state.needs };
  const agasalho = count(state.inventory, 'agasalho') > 0;
  const step = 0.25;
  let h = 0;
  while (h < maxHours && !(wakeWhenRested && h >= 1 && state.needs.energia >= 100)) {
    tickNeeds(state, step, { resting: 'dormindo', place, agasalho });
    state.time += step * 60;
    h += step;
    if (state.needs.saude <= 0) break;
  }
  return { hours: h, place, before, after: { ...state.needs } };
}
