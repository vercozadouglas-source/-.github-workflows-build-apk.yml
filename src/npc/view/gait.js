// Passo e transições dos NPCs (11.9a P3). Funções puras (sem Three.js), testadas em tests/characters.test.js.
// Regra do passo: o ciclo de pernas e braços avança pela DISTÂNCIA andada (não pelo relógio), então o pé não escorrega
// e o NPC não "anda no lugar" quando a simulação para (mochila aberta, conversa, pausa).

export const GAIT = {
  cycleLen: 1.5,      // m por ciclo completo (dois passos), para altura 1,72 m; escala com a altura
  refSpeed: 1.7,      // m/s em que a amplitude é a de referência (ritmo 1,5 min/s: 1,15 × 1,5)
  minWalk: 0.2,       // abaixo disto (m/s medido) não é andar: vira parado
  teleport: 6,        // acima disto é pulo da simulação (modo abstrato → perto), não passo
  blend: 0.25,        // s de mistura entre posturas
  lodNear: 15,        // m: animação completa; além, a 15 Hz e sem olhar em volta
  seatAhead: 0.5,     // m: onde ficam os pés de quem senta (11.9b)
  seatMin: 0.3,       // m: desnível entre o assento e o chão dos pés para contar como banco
  seatMax: 0.6,
};

/** 11.9b: altura do assento para quem está sentado: desnível entre o chão sob o corpo e o chão onde ficam os pés.
 *  Dentro de [seatMin, seatMax] = banco (coxa reta, pé no chão); fora disso (chão plano, degrau baixo, muro alto) = 0, senta no chão. */
export function seatHeight(under, ahead) {
  const d = under - ahead;
  return d >= GAIT.seatMin && d <= GAIT.seatMax ? d : 0;
}

const TAU = Math.PI * 2;
export const smoothstep = (x) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };

/** Passo medido no quadro: distância andada e velocidade. Pulo da simulação não conta como passo. */
export function measureStep(dist, dt) {
  if (!(dt > 1e-5)) return { moved: 0, speed: 0 };
  const speed = dist / dt;
  return speed > GAIT.teleport ? { moved: 0, speed: 0 } : { moved: dist, speed };
}

/** Velocidade suavizada (evita piscar entre andar e parar nos degraus da simulação). */
export const smoothSpeed = (prev, inst, dt) => prev + (inst - prev) * Math.min(1, dt * 10);

/** Andar sem se mover (pausa, conversa) vira parado. */
export const effectivePosture = (posture, speed) => (posture === 'walk' && speed < GAIT.minWalk ? 'idle' : posture);

/** Fase do ciclo (0..2π) depois de andar `moved` metros; `k` = altura / 1,72 (gente mais alta dá passo maior). */
export const advancePhase = (phase, moved, k = 1) => (phase + (moved / (GAIT.cycleLen * k)) * TAU) % TAU;

/** Amplitude da coxa (rad) pela velocidade: passo curto devagar, até um pouco mais longo se correr. */
export const walkAmplitude = (speed) => 0.45 * Math.min(1.15, Math.max(0.35, speed / GAIT.refSpeed));

/** Peso da mistura entre a postura de antes e a nova, `left` segundos restantes de GAIT.blend. */
export const blendWeight = (left) => smoothstep(1 - left / GAIT.blend);

/** Ângulo relativo (−π..π) de `to` em relação a `from`. */
export const relativeYaw = (from, to) => { let d = (to - from) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
