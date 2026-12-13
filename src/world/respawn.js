import { hourOf, dayOf } from '../core/clock.js';
import { ITEMS } from '../inventory/items.js';

// Reaparecimento inteligente (11.10). Puro: só lê/escreve dados do estado.
// - Cada item tem o lugar original e, às vezes, lugares alternativos (p.spots). Ao ser pego, sorteia onde volta.
// - Janela de horário (p.window = [de, até] em horas): fora dela, espera a próxima abertura (papelão da feira só depois que ela fecha).
// - Cota por zona (setor) e categoria, por dia: igual à soma do que os itens da zona dão hoje (não muda a quantidade, só segura emendas de dia).
// - Na hora de voltar: não aparece a menos de NEAR metros do jogador (sem item "brotando" na frente) e pausa na chuva.
// Estado: world.pickups[id] = minuto em que volta (já existia) · world.lugar[id] = índice do lugar · world.zonas[zona] = { dia, cat: { n } }.

export const RESPAWN = { near: 12, postpone: 15, rainPause: 30, lookAhead: 3, nextMorning: 6 };

export const spotsOf = (p) => [[p.x, p.y, p.z], ...(p.spots || [])];

/** Onde o item está (ou vai aparecer). Save antigo sem o campo: lugar original. */
export function spotOf(state, p) {
  const all = spotsOf(p), s = all[state.world.lugar?.[p.id] ?? 0] || all[0];
  return { x: s[0], y: s[1], z: s[2] };
}

export const categoryOf = (item) => (ITEMS[item]?.use?.fome > 0 ? 'comida' : item === 'garrafa_vazia' || item === 'papelao' ? item : 'outros');

export function inWindow(p, min) {
  if (!p.window) return true;
  const h = hourOf(min), [a, b] = p.window;
  return a <= b ? h >= a && h < b : h >= a || h < b;
}

/** Primeiro minuto a partir de `min` dentro da janela do item. */
export function nextOpen(p, min) {
  if (inWindow(p, min)) return min;
  let s = (dayOf(min) - 1) * 1440 + p.window[0] * 60;
  if (s < min) s += 1440;
  return s;
}

/** Quando volta, se for pego em `takenAt`. */
export const respawnAt = (p, takenAt) => nextOpen(p, takenAt + p.respawnH * 60);

/** Quantos por dia, para quem pega assim que aparece (média de 7 dias, com a janela). Itens de evento: 0. */
export function perDay(p) {
  if (!(p.respawnH < 1000)) return 0;
  let t = nextOpen(p, 0), n = 0;
  while (t < 7 * 1440) { n++; t = respawnAt(p, t); }
  return n / 7;
}

/** Prepara uma região: zona de cada item (setor onde ele está) e cota diária por zona e categoria. Chamado uma vez em regions.js. */
export function prepareRegion(def) {
  const quota = {};
  for (const p of def.pickups || []) {
    const sec = def.sectors.find(({ area: [x0, z0, x1, z1] }) => p.x >= x0 && p.x <= x1 && p.z >= z0 && p.z <= z1);
    p.zone = def.id + ':' + (sec?.id || '?');
    p.cat = categoryOf(p.item);
    const q = (quota[p.zone] ||= {});
    q[p.cat] = (q[p.cat] || 0) + perDay(p);
  }
  for (const p of def.pickups || []) p.quota = Math.ceil(quota[p.zone][p.cat]);
  def.quota = quota;
}

// Sorteio do lugar sem mexer no gerador do save (outros sorteios não mudam de ordem).
function hash(str, n) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0) / 4294967296 * n | 0;
}

/** Item pego: marca quando volta (janela + cota da zona) e onde. */
export function markTaken(state, p) {
  const t = state.time;
  let at = respawnAt(p, t);
  if (p.zone && p.quota) {
    const zs = (state.world.zonas ||= {}), d = dayOf(t);
    const z = (zs[p.zone] = zs[p.zone]?.dia === d ? zs[p.zone] : { dia: d });
    z[p.cat] = (z[p.cat] || 0) + 1;
    if (z[p.cat] >= p.quota) at = Math.max(at, nextOpen(p, d * 1440 + RESPAWN.nextMorning * 60));   // cota do dia cheia: só amanhã cedo
  }
  state.world.pickups[p.id] = at;
  const n = spotsOf(p).length;
  if (n > 1) (state.world.lugar ||= {})[p.id] = hash(p.id + ':' + at, n);
}

/**
 * Chamado a cada segundo de jogo rodando: itens que estão para voltar esperam se o jogador está perto do lugar ou se chove.
 * Pulos de tempo (dormir, viajar) não passam por aqui: o item volta mesmo (a pessoa não viu acontecer).
 */
export function respawnTick(state, pickups, pos, raining) {
  const now = state.time, w = state.world.pickups;
  for (const p of pickups) {
    const t = w[p.id];
    if (!(t > now) || t > now + RESPAWN.lookAhead || !(p.respawnH < 1000)) continue;
    if (raining) { w[p.id] = now + RESPAWN.rainPause; continue; }
    const s = spotOf(state, p);
    if (Math.hypot(s.x - pos.x, s.z - pos.z) < RESPAWN.near) w[p.id] = now + RESPAWN.postpone;
  }
}
