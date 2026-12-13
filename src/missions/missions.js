import noite from './noite.js';

// Missões em arquivos próprios, com o mesmo formato (ver noite.js). Esta camada só junta todas:
// objetivo atual, opções extras nas conversas, licenças para dormir e o que acontece depois de dormir.
export const MISSIONS = [noite];

export function createMissions(state) {
  for (const ms of MISSIONS) ms.init(state);
  const active = () => MISSIONS.filter((ms) => !ms.done(state));
  return {
    /** Depois de carregar outro estado. */
    init() { for (const ms of MISSIONS) ms.init(state); },
    /** Objetivo atual (da primeira missão em andamento) ou null. */
    objective() { const a = active()[0]; return a ? a.objective(state) : null; },
    /** Ganchos para a conversa (src/npc/dialogue.js). */
    hooks: {
      options: (ctx) => active().flatMap((ms) => ms.options(ctx)),
      choose: (ctx, id) => { for (const ms of MISSIONS) { const r = ms.choose(ctx, id); if (r) return r; } return null; },
    },
    canSleep(poiId) {
      for (const ms of MISSIONS) { const r = ms.canSleep(state, poiId); if (!r.ok) return r; }
      return { ok: true };
    },
    afterSleep(info) { for (const ms of active()) { const r = ms.afterSleep(state, info); if (r) return r; } return null; },
    journal() { return MISSIONS.map((ms) => ms.journal(state)); },
  };
}
