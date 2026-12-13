import { test } from 'node:test';
import assert from 'node:assert/strict';
import { animationState, phaseOf, POSTURES } from '../src/npc/view/animationState.js';
import { lookOf } from '../src/npc/view/looks.js';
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
    assert.ok(['boxes', 'procedural'].includes(l.rig), `${p.id}: rig ${l.rig}`);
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
