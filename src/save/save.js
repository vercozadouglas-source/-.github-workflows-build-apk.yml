import { formatDayPeriod } from '../core/clock.js';

// Salvamento local (localStorage). Tudo o que o jogo guarda usa o prefixo "somaisum.",
// e "apagar progresso" remove todas essas chaves, sem deixar nada que restaure a partida.
export const PREFIX = 'somaisum.';
export const SAVE_KEY = PREFIX + 'save.v1';
export const SAVE_FORMAT = 1;

const defaultStorage = () => { try { return globalThis.localStorage || null; } catch (_) { return null; } };

/** Monta o pacote salvo: estado inteiro + ponto seguro do jogador + nome do lugar (para o resumo). */
export function makeSave(state, spot, placeName = '') {
  return {
    format: SAVE_FORMAT,
    savedAt: Date.now(),
    place: placeName,
    player: { x: spot.x, y: spot.y, z: spot.z, yaw: spot.yaw },
    state: JSON.parse(JSON.stringify(state)),
  };
}

export function writeSave(data, storage = defaultStorage()) {
  if (!storage) return { ok: false, reason: 'sem armazenamento' };
  try { storage.setItem(SAVE_KEY, JSON.stringify(data)); return { ok: true }; }
  catch (e) { return { ok: false, reason: 'não coube no armazenamento' }; }
}

const num = (v) => typeof v === 'number' && Number.isFinite(v);

/** Confere o formato antes de usar: um save estragado nunca chega no jogo. */
export function validate(data) {
  if (!data || typeof data !== 'object') return 'formato desconhecido';
  if (data.format !== SAVE_FORMAT) return 'versão diferente do jogo';
  const s = data.state, p = data.player;
  if (!s || !p || ![p.x, p.y, p.z, p.yaw].every(num)) return 'posição inválida';
  if (!num(s.time) || !s.needs || !['sede', 'fome', 'energia', 'saude'].every((k) => num(s.needs[k]))) return 'estado inválido';
  if (!s.inventory || !Array.isArray(s.inventory.items)) return 'mochila inválida';
  if (!s.world || typeof s.world.pickups !== 'object') return 'mundo inválido';
  if (['lugar', 'zonas'].some((k) => s.world[k] !== undefined && (typeof s.world[k] !== 'object' || s.world[k] === null))) return 'mundo inválido';   // 11.10: saves antigos não têm
  if (s.region !== undefined && typeof s.region !== 'string') return 'região inválida';   // saves antigos não têm: Lapa
  if (s.money !== undefined && !num(s.money)) return 'dinheiro inválido';                // 11.5: saves antigos não têm: 0
  return null;
}

/** { status: 'vazio' | 'ok' | 'invalido', data?, reason? } */
export function readSave(storage = defaultStorage()) {
  let raw = null;
  try { raw = storage?.getItem(SAVE_KEY) ?? null; } catch (_) { return { status: 'vazio' }; }
  if (raw == null) return { status: 'vazio' };
  let data;
  try { data = JSON.parse(raw); } catch (_) { return { status: 'invalido', reason: 'arquivo corrompido' }; }
  const why = validate(data);
  return why ? { status: 'invalido', reason: why } : { status: 'ok', data };
}

/** "Dia 2 · 06:10 · Sob o viaduto" */
export const summary = (data) => formatDayPeriod(data.state.time) + (data.place ? ' · ' + data.place : '');

/** Lista as chaves do jogo guardadas no aparelho. */
export function gameKeys(storage = defaultStorage()) {
  const out = [];
  if (!storage) return out;
  for (let i = 0; i < storage.length; i++) { const k = storage.key(i); if (k && k.startsWith(PREFIX)) out.push(k); }
  return out;
}

/** Apaga tudo do jogo (save, configurações e o que vier depois). Retorna { removed, left }. */
export function eraseAll(storage = defaultStorage()) {
  const keys = gameKeys(storage);
  for (const k of keys) { try { storage.removeItem(k); } catch (_) { /* segue */ } }
  return { removed: keys, left: gameKeys(storage) };
}
