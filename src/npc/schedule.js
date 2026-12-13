import { hourOf } from '../core/clock.js';

// Agenda: lista de faixas de horário { from, to, spot | spots, act, pose, hidden }.
// to < from atravessa a meia-noite. Com `spots`, o NPC circula: troca de lugar a cada `every` minutos.
export function slotAt(agenda, minutes) {
  const h = hourOf(minutes);
  for (const s of agenda) {
    const inside = s.from <= s.to ? h >= s.from && h < s.to : h >= s.from || h < s.to;
    if (inside) {
      const spot = s.spots ? s.spots[Math.floor(minutes / (s.every || 40)) % s.spots.length] : s.spot;
      return { ...s, spot };
    }
  }
  return agenda[agenda.length - 1];
}
