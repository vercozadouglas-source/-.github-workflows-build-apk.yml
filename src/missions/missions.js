import noite from './noite.js';
import pochete from './pochete.js';
import vao from './vao.js';

// Missões em arquivos próprios, com o mesmo formato (ver noite.js). Esta camada só junta todas:
// objetivo atual, opções extras nas conversas, licenças para dormir e o que acontece depois de dormir.
export const MISSIONS = [noite, pochete, vao];

export function createMissions(state) {
  for (const ms of MISSIONS) ms.init(state);
  const active = () => MISSIONS.filter((ms) => !ms.done(state));
  return {
    /** Depois de carregar outro estado. */
    init() { for (const ms of MISSIONS) ms.init(state); },
    /** Objetivo atual ou null: de preferência o de uma missão da região onde a pessoa está; senão o da primeira em andamento. */
    objective(region) {
      const list = active().map((ms) => ({ ms, o: ms.objective(state) })).filter((x) => x.o);
      return (list.find((x) => x.ms.region === region) || list[0])?.o ?? null;
    },
    /** Ganchos para a conversa (src/npc/dialogue.js). */
    hooks: {
      // Todas as missões: algumas opções continuam depois de concluída (ex.: pedir a varanda ao Seu Tião).
      options: (ctx) => MISSIONS.flatMap((ms) => ms.options(ctx)),
      choose: (ctx, id) => { for (const ms of MISSIONS) { const r = ms.choose(ctx, id); if (r) return r; } return null; },
    },
    canSleep(poiId) {
      for (const ms of MISSIONS) { const r = ms.canSleep(state, poiId); if (!r.ok) return r; }
      return { ok: true };
    },
    afterSleep(info) { for (const ms of MISSIONS) { const r = ms.afterSleep(state, info); if (r) return r; } return null; },
    /** Diário: só as missões já começadas. */
    journal() { return MISSIONS.map((ms) => ms.journal(state)).filter(Boolean); },
  };
}
