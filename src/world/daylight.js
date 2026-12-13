// Luz do dia (etapa 11.1a): cor do céu, luz ambiente e luz do Sol em função da hora do jogo.
// Só números (sem Three.js): testável no Node. A cena aplica o resultado a cada quadro (src/world/region.js, applyDaylight).
// A hora vem de state.time (minutos de jogo), então o ciclo é o mesmo em qualquer ritmo (1,5 ou 1) e não mexe em fome, sede ou energia.
// Noite: piso mínimo de luz para continuar jogável em tela pequena; o luar soma um pouco conforme a fase e a altura da Lua (11.1b).
import { moonAt } from './celestial.js';

// Quadros-chave por hora: sky = céu/neblina; hemiSky/hemiGround/hemi = luz ambiente; sun/sunI = luz direcional (Sol; à noite, luar fraco).
export const KEYS = [
  { h: 0,    sky: 0x121a28, hemiSky: 0x5a6d90, hemiGround: 0x262325, hemi: 0.8, sun: 0x8ea3c8, sunI: 0.32 },
  { h: 4.5,  sky: 0x141c2b, hemiSky: 0x5a6d90, hemiGround: 0x262325, hemi: 0.8, sun: 0x8ea3c8, sunI: 0.32 },
  { h: 5.5,  sky: 0x4b4f6c, hemiSky: 0x7a7a9a, hemiGround: 0x2c2626, hemi: 0.9,  sun: 0xc88a78, sunI: 0.35 },   // primeira claridade
  { h: 6.3,  sky: 0xe0a070, hemiSky: 0xf0c8a0, hemiGround: 0x4a3c34, hemi: 1.35, sun: 0xffa060, sunI: 0.95 },   // amanhecer alaranjado
  { h: 7.5,  sky: 0xc4d2dc, hemiSky: 0xe3e9ee, hemiGround: 0x5b5046, hemi: 1.85, sun: 0xffdcb0, sunI: 1.55 },   // manhã
  { h: 12,   sky: 0xcfdfea, hemiSky: 0xeef3f6, hemiGround: 0x625649, hemi: 2.2,  sun: 0xfff4e2, sunI: 2.1 },    // meio-dia alto
  { h: 15.5, sky: 0xd6d2bf, hemiSky: 0xece6d6, hemiGround: 0x5e5244, hemi: 2.05, sun: 0xffe0aa, sunI: 1.95 },   // tarde dourada
  { h: 17.4, sky: 0xe39a66, hemiSky: 0xf0c09a, hemiGround: 0x54443a, hemi: 1.5,  sun: 0xff9050, sunI: 1.2 },    // entardecer
  { h: 18.3, sky: 0x9a5a5e, hemiSky: 0xb88a90, hemiGround: 0x3a3030, hemi: 1.05, sun: 0xd86a58, sunI: 0.55 },   // avermelhado
  { h: 19.2, sky: 0x2e3450, hemiSky: 0x60709a, hemiGround: 0x262325, hemi: 0.85, sun: 0x8e8fb8, sunI: 0.3 },    // crepúsculo
  { h: 20.5, sky: 0x141c2b, hemiSky: 0x5a6d90, hemiGround: 0x262325, hemi: 0.8, sun: 0x8ea3c8, sunI: 0.32 },   // noite
  { h: 24,   sky: 0x121a28, hemiSky: 0x5a6d90, hemiGround: 0x262325, hemi: 0.8, sun: 0x8ea3c8, sunI: 0.32 },
];
export const NIGHT_FLOOR = 0.78;          // luz ambiente mínima (piso de visibilidade)
export const SUNRISE = 6, SUNSET = 18;
export const MOON_HEMI = 0.16, MOON_DIR = 0.3;  // quanto a Lua cheia e alta soma à luz da noite   // Sol acima do horizonte entre essas horas

const mix = (a, b, t) => a + (b - a) * t;
function mixColor(a, b, t) {
  const r = Math.round(mix((a >> 16) & 255, (b >> 16) & 255, t));
  const g = Math.round(mix((a >> 8) & 255, (b >> 8) & 255, t));
  const bl = Math.round(mix(a & 255, b & 255, t));
  return (r << 16) | (g << 8) | bl;
}
// Suaviza a passagem entre quadros (sem "quinas" de cor).
const ease = (t) => t * t * (3 - 2 * t);

/**
 * Luz para um instante (minutos de jogo). Retorna cores em hex e a direção da luz direcional (vetor unitário apontando PARA a luz).
 * Leste = +x; o Sol nasce a leste, passa alto um pouco ao norte (-z) e se põe a oeste. À noite, a luz direcional é o luar, alto e fixo.
 */
export function daylightAt(minutes) {
  const h = ((minutes / 60) % 24 + 24) % 24;
  let i = 0;
  while (i < KEYS.length - 2 && KEYS[i + 1].h <= h) i++;
  const a = KEYS[i], b = KEYS[i + 1];
  const t = ease((h - a.h) / (b.h - a.h));
  const out = {
    hour: h,
    sky: mixColor(a.sky, b.sky, t),
    hemiSky: mixColor(a.hemiSky, b.hemiSky, t),
    hemiGround: mixColor(a.hemiGround, b.hemiGround, t),
    hemi: Math.max(NIGHT_FLOOR, mix(a.hemi, b.hemi, t)),
    sun: mixColor(a.sun, b.sun, t),
    sunI: mix(a.sunI, b.sunI, t),
  };
  // Direção: arco do Sol de dia; luar alto à noite; mistura suave na primeira e na última 1,2 h de Sol.
  const day = Math.min(1, Math.max(0, (h - SUNRISE) / (SUNSET - SUNRISE)));
  const ang = day * Math.PI;                                      // 0 = leste, π = oeste
  const sunDir = [Math.cos(ang), Math.max(0.12, Math.sin(ang)) * 1.1, -0.35];
  const moonDir = [-0.3, 1, 0.45];
  const edge = Math.min(Math.abs(h - SUNRISE), Math.abs(h - SUNSET));
  const isDay = h > SUNRISE && h < SUNSET;
  const w = isDay ? Math.min(1, edge / 1.2) : 0;                  // peso do Sol
  const d = sunDir.map((v, k) => mix(moonDir[k], v, w));
  const len = Math.hypot(...d);
  out.dir = d.map((v) => v / len);
  out.night = !isDay && (h >= 19.2 || h < 5.5);
  // Luar (11.1b): peso da noite sobe no crepúsculo (19h10-20h30) e desce na primeira claridade (4h30-5h30).
  const nightW = h >= 20.5 || h < 4.5 ? 1 : h >= 19.2 ? ease((h - 19.2) / 1.3) : h < 5.5 ? ease((5.5 - h) / 1) : 0;
  const moon = moonAt(minutes);
  const boost = nightW * moon.illum * moon.up;           // 0 (Lua nova ou abaixo do horizonte) a 1 (cheia, alta)
  out.hemi += MOON_HEMI * boost;
  out.sunI += MOON_DIR * boost;
  out.moon = moon;
  out.nightW = nightW;
  return out;
}

/** Brilho percebido aproximado (0-1) de uma cor hex: para testes e para decidir luzes da cidade (11.1c). */
export function luminance(hex) {
  return (0.2126 * ((hex >> 16) & 255) + 0.7152 * ((hex >> 8) & 255) + 0.0722 * (hex & 255)) / 255;
}

/**
 * Luzes da cidade (11.1c), de 0 a 1. Postes: acendem entre 17h40 e 18h50 (cada poste num momento, ver cityLights.js) e apagam
 * entre 5h20 e 6h20. Janelas: acendem entre 17h50 e 19h20; depois da meia-noite metade apaga (gente dormindo); apagam no amanhecer.
 */
export function cityLightLevels(minutes) {
  const h = ((minutes / 60) % 24 + 24) % 24;
  const ramp = (a, b) => ease(Math.min(1, Math.max(0, (h - a) / (b - a))));
  const lamps = h >= 12 ? ramp(17.67, 18.83) : 1 - ramp(5.33, 6.33);
  const windows = h >= 12 ? ramp(17.83, 19.33) : (1 - 0.5 * ramp(0, 1.5)) * (1 - ramp(5.5, 6.5)) + 0;
  return { lamps, windows };
}
