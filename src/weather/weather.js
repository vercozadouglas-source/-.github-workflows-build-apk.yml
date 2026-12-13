// Clima (etapa 11.2b): limpo, nublado, chuva (só de dia) e garoa (madrugada, regra antiga de events.js).
// Funções puras sobre o estado: sem DOM nem Three.js, testáveis no Node.
// - O tempo de cada dia é sorteado uma vez (às 5h, pelos eventos) com o sorteio do jogo e guardado em state.events.clima[d].
//   Quem só desenha (céu, som) lê o que foi guardado e nunca sorteia.
// - Chuva sempre avisada 1 h antes (events.js). Efeito só ao relento; cobertura (toldo, marquise, viaduto) protege.

import { dayOf, hourOf } from '../core/clock.js';
import { rand } from '../core/rng.js';
import { cloudCoverAt } from '../world/clouds.js';

export const RAIN = {
  chance: 0.2,            // dias com chuva
  cloudyChance: 0.25,     // dos dias sem chuva, quantos ficam nublados
  startFrom: 10 * 60, startTo: 16 * 60,   // começa entre 10h e 16h (minutos do dia)
  durMin: 60, durMax: 150,                // dura 1 h a 2 h30
  ramp: 20,               // minutos para chegar à força total e para parar
  warn: 60,               // aviso antes de começar
  cloudsBefore: 120,      // céu começa a fechar 2 h antes
  cloudsAfter: 90,        // e abre em 1 h30 depois
  wetAt: 0.3,             // a partir desta intensidade molha quem está ao relento
  energyMult: 1.5,        // energia andando na chuva ao relento (4 → 6 por hora)
  camaAfter: 30,          // minutos seguidos na chuva até encharcar a cama de papelão
};
const SORT_FROM = 5;      // hora em que o tempo do dia é sorteado

const smooth = (t) => t * t * (3 - 2 * t);
const ramp = (x, a, b) => smooth(Math.min(1, Math.max(0, (x - a) / (b - a))));

/** Tempo já sorteado do dia d (ou undefined). Nunca sorteia. */
export const storedDay = (state, d) => state.events?.clima?.[d];

/** Sorteia (uma vez) e guarda o tempo do dia d. O 1º dia é sempre limpo (a pessoa está aprendendo o lugar). */
export function dayWeather(state, d) {
  const c = (state.events.clima ||= {});
  if (c[d]) return c[d];
  if (d <= 1) return (c[d] = { tipo: 'limpo' });
  if (rand(state) < RAIN.chance) {
    const ini = Math.round(RAIN.startFrom + rand(state) * (RAIN.startTo - RAIN.startFrom));
    const fim = ini + Math.round(RAIN.durMin + rand(state) * (RAIN.durMax - RAIN.durMin));
    return (c[d] = { tipo: 'chuva', ini, fim });
  }
  return (c[d] = { tipo: rand(state) < RAIN.cloudyChance ? 'nublado' : 'limpo' });
}

/** Sorteia o dia atual se já passou das 5h (chamado pelos eventos, uma vez por minuto de jogo). */
export function sortToday(state, t = state.time) {
  if (hourOf(t) >= SORT_FROM) return dayWeather(state, dayOf(t));
  return storedDay(state, dayOf(t));
}

/** Intensidade da chuva 0..1 num dia já sorteado, em minutos do dia. */
export function rainOfDay(w, m) {
  if (!w || w.tipo !== 'chuva') return 0;
  if (m < w.ini || m > w.fim + RAIN.ramp) return 0;
  return Math.min(ramp(m, w.ini, w.ini + RAIN.ramp), 1 - ramp(m, w.fim, w.fim + RAIN.ramp));
}

/** Intensidade da chuva agora (0..1). Só lê o que já foi sorteado. */
export function rainAt(state, t = state.time) {
  return rainOfDay(storedDay(state, dayOf(t)), t % 1440);
}

/** Cobertura de nuvens 0..1: base + garoa (clouds.js) + dia nublado ou chuvoso. Só lê o que já foi sorteado. */
export function coverAt(state, t = state.time) {
  let c = cloudCoverAt(t, (d) => state.events?.garoa?.[d]);
  const w = storedDay(state, dayOf(t)), m = t % 1440;
  if (w?.tipo === 'nublado') c = Math.max(c, 0.7 * ramp(m, 5 * 60, 7 * 60));
  if (w?.tipo === 'chuva') {
    const k = Math.min(ramp(m, w.ini - RAIN.cloudsBefore, w.ini), 1 - ramp(m, w.fim, w.fim + RAIN.cloudsAfter));
    c += (0.95 - c) * Math.max(0, k);
  }
  return c;
}

/** Resumo para quem precisa: { tipo, rain, cover }. tipo é o que se vê agora. */
export function weatherAt(state, t = state.time) {
  const rain = rainAt(state, t), cover = coverAt(state, t);
  const g = state.events?.garoa, h = hourOf(t), d = dayOf(t);
  const garoa = (h >= 22 && g?.[d]) || (h < 5 && g?.[d - 1]);
  const tipo = rain > 0 ? 'chuva' : garoa ? 'garoa' : cover >= 0.65 ? 'nublado' : 'limpo';
  return { tipo, rain, cover };
}

/** A posição está debaixo de alguma cobertura? covers: [{ x0, z0, x1, z1, y }] (y = altura do teto). */
export function isCovered(covers, pos) {
  if (!covers) return false;
  for (const c of covers) {
    if (pos.x >= c.x0 && pos.x <= c.x1 && pos.z >= c.z0 && pos.z <= c.z1 && pos.y < c.y) return true;
  }
  return false;
}

// ---------- Visual (11.2c): o que cai do céu e o chão molhado. Só leem; nunca sorteiam. ----------

/** O que está caindo agora: { kind: 'chuva' | 'garoa' | null, k: 0..1 }. A garoa entra e sai em 20 min (22h, 5h). */
export function precipAt(state, t = state.time) {
  const r = rainAt(state, t);
  if (r > 0) return { kind: 'chuva', k: r };
  const g = state.events?.garoa, h = hourOf(t), d = dayOf(t);
  if (h >= 22 && g?.[d]) return { kind: 'garoa', k: ramp(h, 22, 22 + 1 / 3) };
  if (h < 5 + 1 / 3 && g?.[d - 1]) return { kind: 'garoa', k: h < 5 ? 1 : 1 - ramp(h, 5, 5 + 1 / 3) };
  return { kind: null, k: 0 };
}

export const WET = { chuvaIn: 15, garoa: 0.6, dry: 120 };   // min até encharcar na chuva; garoa molha menos; min para secar

/** Chão molhado 0..1: molha com a chuva ou a garoa e seca devagar (2 h) depois. */
export function wetnessAt(state, t = state.time) {
  const d = dayOf(t), m = t % 1440;
  let wet = 0;
  const w = storedDay(state, d);
  if (w?.tipo === 'chuva' && m >= w.ini) {
    const end = w.fim + RAIN.ramp;
    wet = m <= end ? Math.min(1, (m - w.ini) / WET.chuvaIn) : Math.max(0, 1 - (m - end) / WET.dry);
  }
  const g = state.events?.garoa, h = m / 60;
  if (h >= 22 && g?.[d]) wet = Math.max(wet, WET.garoa * Math.min(1, (m - 22 * 60) / 30));
  if (g?.[d - 1] && m < 5 * 60) wet = Math.max(wet, WET.garoa);
  if (g?.[d - 1] && m >= 5 * 60) wet = Math.max(wet, WET.garoa * Math.max(0, 1 - (m - 5 * 60) / WET.dry));
  return wet;
}
