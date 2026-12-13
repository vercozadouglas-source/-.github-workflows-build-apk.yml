// Sol e Lua (etapa 11.1b): posições no céu e fase da Lua a partir do tempo do jogo. Só números (testável no Node).
// Convenção: leste = +x, para cima = +y; o arco passa um pouco ao norte (-z). Vetores unitários apontando PARA o astro.
// Fase: ciclo sinódico de 29,53 dias de jogo, contínuo em minutos. A Lua "atrasa" em relação ao Sol phase × 360°:
// nova junto do Sol, cheia do lado oposto (nasce ao pôr do sol). A parte iluminada sai da geometria (o lado virado para o Sol).

export const SYNODIC_DAYS = 29.53;
export const PHASE_DAY1 = 0.18;   // o jogo começa com Lua crescente (escolha de clima; registrada no RESUMO)
const TILT = -0.35;               // inclinação do arco para o norte

const norm = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); };
/** Direção de um astro num arco diário: a = 0 nascendo a leste, π/2 no alto, π se pondo a oeste, abaixo do horizonte de π a 2π. */
export const arcDir = (a) => norm([Math.cos(a), Math.sin(a), TILT]);

/** Ângulo do Sol: nasce às 6h, põe-se às 18h. */
export const sunAngle = (minutes) => ((minutes / 60 - 6) / 12) * Math.PI;
export const sunDir = (minutes) => arcDir(sunAngle(minutes));

/** Fase de 0 a 1 (0 nova, 0,25 quarto crescente, 0,5 cheia, 0,75 quarto minguante). */
export function moonPhase(minutes) {
  const p = PHASE_DAY1 + minutes / 1440 / SYNODIC_DAYS;
  return p - Math.floor(p);
}
/** Fração iluminada do disco (0 nova, 1 cheia). */
export const illumination = (phase) => (1 - Math.cos(phase * 2 * Math.PI)) / 2;

const NAMES = ['nova', 'crescente', 'quarto crescente', 'crescente gibosa', 'cheia', 'minguante gibosa', 'quarto minguante', 'minguante'];
export const phaseName = (phase) => NAMES[Math.round(phase * 8) % 8];

export function moonAt(minutes) {
  const phase = moonPhase(minutes);
  const dir = arcDir(sunAngle(minutes) - phase * 2 * Math.PI);
  return { phase, illum: illumination(phase), dir, name: phaseName(phase), up: Math.max(0, Math.min(1, dir[1] * 4)) };
}
