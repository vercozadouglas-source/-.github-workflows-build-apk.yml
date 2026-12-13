// Relógio do jogo. O tempo é guardado em minutos de jogo desde o dia 1, 00:00.
// Ritmo do tempo: minutos de jogo por segundo real. Padrão 1,5 (dia = 16 min reais); o ritmo original 1 (dia = 24 min)
// continua disponível nas configurações para comparar. Todo o balanço (necessidades, sono, agendas, eventos, garoa,
// reaparecimento de itens, missão, confiança) é medido em tempo de JOGO, então não muda com o ritmo.
// O que acontece em tempo real e depende do relógio (NPCs andando) é compensado pelo ritmo (src/npc/npcs.js).
export const RATES = [1.5, 1];
export const DEFAULT_RATE = 1.5;
export const TIME = { rate: DEFAULT_RATE };
export function setTimeRate(r) { TIME.rate = RATES.includes(r) ? r : DEFAULT_RATE; return TIME.rate; }
export const START_MINUTES = 7 * 60;        // começa às 7h do dia 1

export const dayOf = (min) => Math.floor(min / 1440) + 1;
export const hourOf = (min) => (min % 1440) / 60;
export function formatClock(min) {
  const m = Math.floor(min) % 1440;
  const hh = String(Math.floor(m / 60)).padStart(2, '0');
  const mm = String(m % 60).padStart(2, '0');
  return `Dia ${dayOf(min)} · ${hh}:${mm}`;
}
