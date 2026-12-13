// Estado de animação de cada NPC, decidido SÓ a partir da simulação (a simulação nunca chama animação).
// Postura: idle (em pé) · walk · sit · lie · juggle. Conversa não é postura: quem está sentado conversa sentado,
// por isso `talking` vai à parte (o rig que não tem gesto de conversa só ignora).

const POSTURE = { andando: 'walk', sentado: 'sit', deitado: 'lie', malabares: 'juggle', em_pe: 'idle' };

export const POSTURES = ['idle', 'walk', 'sit', 'lie', 'juggle'];

/** @returns {{ posture: string, talking: boolean }} */
export function animationState(e, talkingId = null) {
  return { posture: POSTURE[e.pose] || 'idle', talking: e.id === talkingId };
}

/** Fase do balanço de cada NPC: vem do id (determinística; antes era sorteada a cada vez que a região carregava). */
export function phaseOf(id) {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) { h ^= id.charCodeAt(i); h = Math.imul(h, 16777619); }
  return ((h >>> 0) % 600) / 100;   // 0..6, como era
}
