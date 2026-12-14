import { dayOf } from '../core/clock.js';

// Confiança e memória de baixo custo. Confiança = valor inicial + soma dos eventos lembrados,
// com ofensas perdendo peso a cada dia. Memória guarda os 8 eventos mais recentes.
export const EVENTS = {
  cumprimentou: 3, perguntou: 2, ajudou: 15, deu_item: 0, negociou: 4,
  ofendeu: -25, acordou: -10, recusou: -3, aceitou_ajuda: 1,
  vizinho: 10,   // passou a noite no mesmo teto (missão inicial)
};
const MAX_MEMORY = 8;
const OFFENSE_DECAY_PER_DAY = 0.6;

export function createRelationship() {
  return { memory: [], flags: {} };
}

/** Registra um evento. `value` substitui o peso padrão (ex.: valor de um item dado). */
export function remember(rel, profile, type, time, value) {
  const base = value ?? EVENTS[type] ?? 0;
  const w = base * (profile.mult?.[type] ?? 1);
  rel.memory.push({ type, t: time, w: Math.round(w * 10) / 10 });
  if (rel.memory.length > MAX_MEMORY) rel.memory.shift();
  return w;
}

export function trustOf(rel, profile, now) {
  let t = profile.trust0 || 0;
  for (const m of rel.memory) {
    const days = Math.max(0, (now - m.t) / 1440);
    t += m.w < 0 ? m.w * OFFENSE_DECAY_PER_DAY ** days : m.w;
  }
  return Math.max(-100, Math.min(100, t));
}

export function band(trust) {
  return trust < -15 ? 'desconfiado' : trust < 30 ? 'neutro' : 'amigo';
}

/** Evento marcante mais recente nos últimos 2 dias (para o NPC comentar). */
export function recentMemory(rel, now) {
  for (let i = rel.memory.length - 1; i >= 0; i--) {
    const m = rel.memory[i];
    if (now - m.t > 2 * 1440) break;
    if (['ofendeu', 'acordou'].includes(m.type)) return 'ofensa';
    if (['ajudou', 'deu_item'].includes(m.type) && m.w > 0) return 'ajuda';
  }
  return null;
}

/** Marca algo que só vale uma vez por dia (cumprimentar, pedir ajuda...). */
export function oncePerDay(rel, key, now) {
  const d = dayOf(now);
  if (rel.flags[key] === d) return false;
  rel.flags[key] = d;
  return true;
}
export const doneToday = (rel, key, now) => rel.flags[key] === dayOf(now);
