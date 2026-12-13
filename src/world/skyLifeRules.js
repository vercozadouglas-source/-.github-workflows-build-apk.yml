// Vida no céu (etapa 11.3): QUANDO aparecem pássaros e aviões. Funções puras, sem Three.js (testáveis no Node).
// Só visual: nada disso entra no save nem nas regras. Raridade e sutileza: o céu não vira espetáculo.
// - Passagem de pássaros (bando pequeno batendo asa, cruzando o céu): de dia, mais no amanhecer e no fim da tarde.
// - Urubus planando em círculo, bem alto (comum no céu do Rio): de dia, mais no meio do dia (ar quente).
// - Avião distante: de dia e de noite (à noite só as luzes piscando); some com o céu fechado.
// - Chuva ou garoa: nenhum pássaro. Céu muito fechado: nem avião.

/** Intervalo médio (segundos reais) entre aparições, ou Infinity se não pode aparecer agora. ctx = { hour, rain, cover } */
export function meanGap(kind, { hour, rain = 0, cover = 0 }) {
  const day = hour >= 6 && hour < 18.5;
  if (kind === 'aviao') return cover > 0.85 ? Infinity : 240;
  if (!day || rain > 0) return Infinity;
  if (kind === 'passagem') {
    const busy = (hour >= 6 && hour < 8.5) || (hour >= 16.5 && hour < 18.5);   // pássaros se movem mais cedo e no fim da tarde
    return busy ? 75 : 150;
  }
  if (kind === 'urubus') {
    if (cover > 0.7) return Infinity;
    return hour >= 9.5 && hour < 16 ? 180 : Infinity;
  }
  return Infinity;
}

export const KINDS = ['passagem', 'urubus', 'aviao'];

/**
 * Agenda simples: para cada tipo, sorteia a próxima aparição (exponencial pelo intervalo médio, com mínimo de 1/3 dele).
 * rng() → 0..1 (injetável para testes). Retorna { tick(dt, ctx) → lista de tipos que devem aparecer agora }.
 */
export function createSkyLifeSchedule(rng = Math.random) {
  const next = {};
  const draw = (gap) => (Number.isFinite(gap) ? gap / 3 + -Math.log(1 - rng() * 0.999) * gap * (2 / 3) : Infinity);
  return {
    tick(dt, ctx, busy = () => false) {
      const out = [];
      for (const k of KINDS) {
        const gap = meanGap(k, ctx);
        if (!Number.isFinite(gap)) { next[k] = undefined; continue; }   // condição voltou: sorteia de novo do zero
        if (next[k] === undefined) next[k] = draw(gap);
        next[k] -= dt;
        if (next[k] <= 0) { next[k] = draw(gap); if (!busy(k)) out.push(k); }
      }
      return out;
    },
  };
}
