import { test } from 'node:test';
import assert from 'node:assert/strict';
import { animationState, phaseOf, POSTURES } from '../src/npc/view/animationState.js';
import { lookOf } from '../src/npc/view/looks.js';
import { GAIT, measureStep, smoothSpeed, effectivePosture, advancePhase, walkAmplitude, blendWeight, relativeYaw, seatHeight } from '../src/npc/view/gait.js';
import { ALL_NPCS } from '../src/npc/index.js';
import { createNpcSim } from '../src/npc/npcs.js';
import { createState } from '../src/core/state.js';
import { LAPA_NPCS } from '../src/npc/index.js';

// 11.9a: o desenho dos NPCs só lê a simulação. Aqui a parte pura (sem Three.js); o contrato dos rigs é conferido no e2e `npccount`.

test('11.9a: estado de animação vem da pose da simulação; conversa é à parte da postura', () => {
  const e = (pose, id = 'x') => ({ id, pose });
  const casos = { andando: 'walk', sentado: 'sit', deitado: 'lie', malabares: 'juggle', em_pe: 'idle' };
  for (const [pose, posture] of Object.entries(casos)) {
    assert.deepEqual(animationState(e(pose)), { posture, talking: false });
  }
  assert.equal(animationState(e('inventada')).posture, 'idle', 'pose desconhecida cai em idle');
  assert.deepEqual(animationState(e('sentado', 'jorge'), 'jorge'), { posture: 'sit', talking: true }, 'quem está sentado conversa sentado');
  assert.deepEqual(animationState(e('em_pe', 'jorge'), 'cida'), { posture: 'idle', talking: false });
  for (const p of Object.values(casos)) assert.ok(POSTURES.includes(p));
});

test('11.9a: fase do balanço é determinística pelo id e fica em 0..6', () => {
  for (const p of ALL_NPCS) {
    const f = phaseOf(p.id);
    assert.equal(f, phaseOf(p.id));
    assert.ok(f >= 0 && f < 6, `${p.id}: ${f}`);
  }
  assert.notEqual(phaseOf('jorge'), phaseOf('cida'));
});

test('11.9a: look de todo NPC tem o corpo escolhido (padrão: caixas) e altura humana', () => {
  for (const p of ALL_NPCS) {
    const l = lookOf(p);
    assert.ok(['boxes', 'procedural', 'animal'].includes(l.rig), `${p.id}: rig ${l.rig}`);
    if (p.kind === 'animal') { assert.equal(l.rig, 'animal'); assert.ok(['cao', 'gato'].includes(l.species), p.id); assert.equal(typeof l.color, 'number'); continue; }   // animal (11.6)
    assert.ok(l.height >= 1.55 && l.height <= 1.85, `${p.id}: altura ${l.height}`);
    for (const k of ['skin', 'top', 'legs', 'hair']) assert.equal(typeof l[k], 'number', `${p.id}.${k}`);
  }
  assert.equal(lookOf({ look: { height: 1.6 } }).rig, 'boxes');
});

test('11.9a: a simulação não depende do desenho (nada do perfil/sim importa Three.js nem o diretor)', () => {
  const st = createState(1);
  const sim = createNpcSim(LAPA_NPCS, st);
  sim.update(1, { x: 0, y: 0, z: 0 });
  for (const e of sim.list) assert.ok(['andando', 'sentado', 'deitado', 'malabares', 'em_pe'].includes(e.pose), `${e.id}: ${e.pose}`);
  // o estado de animação nunca escreve de volta na simulação
  const antes = JSON.stringify(st.npcs);
  for (const e of sim.list) animationState(e, e.id);
  assert.equal(JSON.stringify(st.npcs), antes);
});

test('11.9b: os 6 NPCs usam o corpo procedural (o de caixas fica no código como reserva)', () => {
  for (const p of ALL_NPCS) assert.equal(lookOf(p).rig, p.kind === 'animal' ? 'animal' : 'procedural', p.id);
  assert.equal(lookOf({ look: {} }).rig, 'boxes', 'sem rig no look = caixas');
});

test('11.9b: banco ou chão, pelo desnível entre o chão sob o corpo e o chão dos pés', () => {
  assert.equal(seatHeight(2.48, 2.0), 0.48, 'banco de 48 cm');
  assert.equal(seatHeight(0.15, 0.15), 0, 'chão plano (beco)');
  assert.equal(seatHeight(4.25, 4.25), 0, 'varanda sem cadeira');
  assert.equal(seatHeight(0.36, 0.18), 0, 'degrau baixo não é banco');
  assert.equal(seatHeight(1.2, 0.15), 0, 'muro alto não é banco');
  assert.equal(seatHeight(0.15, 0.48), 0, 'pés mais altos que o corpo');
});

test('11.9a P3: o passo vem da distância andada: andar sem se mover (pausa, conversa) vira parado', () => {
  assert.equal(effectivePosture('walk', 0), 'idle');
  assert.equal(effectivePosture('walk', GAIT.minWalk - 0.01), 'idle');
  assert.equal(effectivePosture('walk', 1.2), 'walk');
  for (const p of ['idle', 'sit', 'lie', 'juggle']) assert.equal(effectivePosture(p, 0), p, 'só andar é rebaixado');
  // pulo da simulação (modo abstrato → perto) não é passo
  assert.deepEqual(measureStep(30, 0.016), { moved: 0, speed: 0 });
  assert.deepEqual(measureStep(0.5, 0), { moved: 0, speed: 0 }, 'sem tempo: sem passo');
  const r = measureStep(0.0283, 0.0167);
  assert.ok(Math.abs(r.speed - 1.7) < 0.02 && r.moved === 0.0283);
  // suavização converge e não passa do alvo
  let v = 0; for (let i = 0; i < 60; i++) v = smoothSpeed(v, 1.7, 0.0167);
  assert.ok(v > 1.65 && v <= 1.7);
  let z = 1.7; for (let i = 0; i < 15; i++) z = smoothSpeed(z, 0, 0.0167);
  assert.ok(z < GAIT.minWalk, `parou em 0,25 s? ${z.toFixed(3)}`);
});

test('11.9a P3: o ciclo do passo avança pela distância (1,5 m = 1 ciclo; mais alto, passo maior)', () => {
  const TAU = Math.PI * 2;
  assert.ok(Math.abs(advancePhase(0, GAIT.cycleLen, 1) - 0) < 1e-9 || Math.abs(advancePhase(0, GAIT.cycleLen, 1) - TAU) < 1e-9, 'um ciclo volta ao começo');
  assert.ok(Math.abs(advancePhase(0, GAIT.cycleLen / 2, 1) - Math.PI) < 1e-9, 'meio ciclo = π');
  assert.ok(advancePhase(0, 0.5, 1.1) < advancePhase(0, 0.5, 1), 'mais alto, mesmo caminho avança menos o ciclo');
  let ph = 0, total = 0; for (let i = 0; i < 1000; i++) { ph = advancePhase(ph, 0.01); total += 0.01; }
  assert.ok(ph >= 0 && ph < TAU);
  assert.ok(Math.abs(ph - ((total / GAIT.cycleLen) * TAU) % TAU) < 1e-6, 'sem deriva ao somar passos pequenos');
  assert.ok(walkAmplitude(0.3) >= 0.45 * 0.35 - 1e-9 && walkAmplitude(5) <= 0.45 * 1.15 + 1e-9 && walkAmplitude(1.15) < walkAmplitude(1.7));
});

test('11.9a P3: mistura de posturas é suave, monotônica e fecha em 1; olhar relativo dá a volta curta', () => {
  assert.equal(blendWeight(GAIT.blend), 0);
  assert.equal(blendWeight(0), 1);
  let prev = -1; for (let l = GAIT.blend; l >= 0; l -= 0.01) { const w = blendWeight(l); assert.ok(w >= prev - 1e-12); prev = w; }
  assert.ok(Math.abs(relativeYaw(0.1, -0.1) + 0.2) < 1e-9);
  assert.ok(Math.abs(relativeYaw(3.0, -3.0) - (2 * Math.PI - 6)) < 1e-9, 'pela volta curta');
  assert.ok(Math.abs(relativeYaw(-3.0, 3.0) + (2 * Math.PI - 6)) < 1e-9);
});
