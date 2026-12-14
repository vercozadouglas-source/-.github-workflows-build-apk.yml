import { SUBST } from './config.js';
import { dayOf } from '../core/clock.js';

// Substâncias (11.7a). Estado em state.subst (criado ao primeiro uso; save antigo sem o campo vale "nunca usou").
// Só dados simples; o efeito imediato do item fica em ITEMS[...].use, o resto (saúde, dependência, fome mais lenta, fissura) aqui.

const get = (state) => (state.subst ||= { cigarro: { dep: 0, last: null, fissuraAvisada: false, usos: 0 } });

/** Dependência de cigarro agora (cai por dia sem fumar). */
export function dependencia(state, id = 'cigarro') {
  const s = get(state)[id], c = SUBST[id];
  if (!s || s.last == null) return s?.dep ?? 0;
  return Math.max(0, s.dep - c.depDecayPerDay * (state.time - s.last) / 1440);
}

/** Fumou um cigarro (o item já foi gasto e a energia/sede já foram aplicadas por useItem). Retorna texto extra. */
export function fumar(state) {
  const s = get(state).cigarro, c = SUBST.cigarro;
  s.dep = Math.min(100, dependencia(state) + c.dep);
  s.last = state.time; s.fissuraAvisada = false; s.usos++;
  state.needs.saude = Math.max(0, state.needs.saude - c.saude);
  state.health.causes.cigarro = (state.health.causes.cigarro || 0) + c.saude;
  return 'A fome dá uma trégua, a garganta reclama.';
}

/** Efeitos que valem agora sobre as necessidades: { fomeMult, energiaMult }. */
export function efeitos(state) {
  const s = state.subst?.cigarro, c = SUBST.cigarro, e = { fomeMult: 1, energiaMult: 1 };
  if (!s || s.last == null) return e;
  const h = (state.time - s.last) / 60;
  if (h >= 0 && h < c.fomeHours) e.fomeMult = c.fomeMult;
  if (h >= c.fissuraHours && dependencia(state) > c.fissuraDep) e.energiaMult = c.fissuraEnergyMult;
  return e;
}

/** Aviso antecipado da fissura (uma vez por vez). Retorna { text } ou null. */
export function avisoFissura(state) {
  const s = state.subst?.cigarro, c = SUBST.cigarro;
  if (!s || s.last == null || s.fissuraAvisada) return null;
  if ((state.time - s.last) / 60 < c.fissuraHours || dependencia(state) <= c.fissuraDep) return null;
  s.fissuraAvisada = true;
  return { text: 'Você está com vontade de fumar e inquieto. Enquanto não fuma, cansa mais rápido. A vontade passa com os dias.' };
}

export { dayOf };
