// Relógio do jogo. O tempo é guardado em minutos de jogo desde o dia 1, 00:00.
export const MINUTES_PER_REAL_SECOND = 1;   // 1 s real = 1 min de jogo (dia = 24 min reais)
export const START_MINUTES = 7 * 60;        // começa às 7h do dia 1

export const dayOf = (min) => Math.floor(min / 1440) + 1;
export const hourOf = (min) => (min % 1440) / 60;
export function formatClock(min) {
  const m = Math.floor(min) % 1440;
  const hh = String(Math.floor(m / 60)).padStart(2, '0');
  const mm = String(m % 60).padStart(2, '0');
  return `Dia ${dayOf(min)} · ${hh}:${mm}`;
}
