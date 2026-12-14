// Nuvens (etapa 11.2a): quanto do céu está coberto, a cada hora do jogo. Funções puras, sem DOM nem Three.js.
// - A cobertura muda devagar ao longo do dia (sorteio fixo por trecho de 6 h, a partir do número do dia: não usa o
//   sorteio do save, não muda o save e é igual ao recarregar).
// - Nas madrugadas de garoa o céu fecha aos poucos antes dela começar (20h30 → 22h) e abre de novo no amanhecer (5h → 6h30).
//   Só lê a garoa já sorteada pelos eventos (nunca sorteia): o momento e a regra da garoa continuam em events.js.
// - O clima completo (limpo / nublado / garoa / chuva) vem na 11.2b e vai usar esta mesma cobertura.

const SEG = 6 * 60;                       // minutos entre dois pontos de cobertura
const MIN_COVER = 0.08, MAX_COVER = 0.62;  // sem garoa: de quase limpo a parcialmente nublado
export const GAROA_COVER = 0.88;

/** Sorteio fixo 0..1 para o trecho k (inteiro). */
function hash01(k) {
  let x = (k * 2654435761) >>> 0;
  x ^= x >>> 15; x = Math.imul(x, 2246822519) >>> 0; x ^= x >>> 13; x = Math.imul(x, 3266489917) >>> 0; x ^= x >>> 16;
  return (x >>> 0) / 4294967296;
}
const smooth = (t) => t * t * (3 - 2 * t);
const clamp01 = (t) => Math.min(1, Math.max(0, t));
const ramp = (x, a, b) => smooth(clamp01((x - a) / (b - a)));

/** Cobertura de base (sem garoa) para os minutos de jogo: 0..1, contínua. */
export function baseCover(minutes) {
  const s = Math.max(0, minutes) / SEG, k = Math.floor(s);
  const v = (i) => { const h = hash01(i + 7); return MIN_COVER + (MAX_COVER - MIN_COVER) * h * h; };   // mais céu limpo do que nublado
  return v(k) + (v(k + 1) - v(k)) * smooth(s - k);
}

/**
 * Quanto a garoa da madrugada pesa agora (0..1). garoaNight(d) diz se a noite que começa no dia d tem garoa,
 * ou undefined se ainda não foi sorteada (conta como não).
 */
export function garoaWeight(minutes, garoaNight) {
  const d = Math.floor(minutes / 1440) + 1, h = (minutes % 1440) / 60;
  if (h >= 19) return garoaNight(d) ? ramp(h, 20.5, 22) : 0;
  if (h < 7) return garoaNight(d - 1) ? 1 - ramp(h, 5, 6.5) : 0;
  return 0;
}

/** Cobertura final 0..1. */
export function cloudCoverAt(minutes, garoaNight = () => false) {
  const b = baseCover(minutes), g = garoaWeight(minutes, garoaNight);
  return b + (Math.max(b, GAROA_COVER) - b) * g;
}

/**
 * Luz com nuvens: céu fechado tira força do Sol (sombra some) e deixa a luz mais difusa e um pouco mais cinza.
 * L = daylightAt(min). Devolve um novo objeto; não mexe em L. Com cobertura baixa praticamente não muda nada.
 */
export function cloudyLight(L, cover, rain = 0) {
  const c = clamp01((cover - 0.3) / 0.7);     // até 30% de cobertura o Sol passa inteiro
  const day = 1 - L.nightW;
  return {
    ...L,
    sunI: L.sunI * (1 - 0.6 * c) * (1 - 0.3 * rain),
    hemi: L.hemi * (1 + 0.12 * c * day) * (1 - 0.15 * rain),   // luz difusa compensa parte do Sol; na chuva (11.2b) cai um pouco
    sky: grey(L.sky, 0.38 * c),
    hemiSky: grey(L.hemiSky, 0.3 * c),
    sun: grey(L.sun, 0.25 * c),
  };
}

/** Puxa a cor para o cinza de mesma luminância (fração t). */
export function grey(hex, t) {
  if (t <= 0) return hex;
  const r = (hex >> 16) & 255, g = (hex >> 8) & 255, b = hex & 255;
  const y = 0.299 * r + 0.587 * g + 0.114 * b;
  const m = (c) => Math.round(c + (y - c) * t);
  return (m(r) << 16) | (m(g) << 8) | m(b);
}
