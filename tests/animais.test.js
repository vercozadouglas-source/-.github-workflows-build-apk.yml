import './helpers/useThree.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';

const { createAnimalRig } = await import('../src/npc/view/rigs/animal.js');
const { BODY_MAT } = await import('../src/npc/view/rigs/procedural.js');

// 11.6 P3: rig de animal (cachorro e gato): 1 malha com esqueleto, material compartilhado, pés/barriga no chão em cada postura.
const LOOKS = { cao: { species: 'cao', color: 0xc0884a, color2: 0xe8d8b8 }, gato: { species: 'gato', color: 0x8a8a90, color2: 0xe8e4e0 } };

for (const [nome, look] of Object.entries(LOOKS)) {
  test(`11.6 P3: ${nome}: 1 malha, ≤ 400 triângulos, pesos válidos, cores finitas, material compartilhado com o corpo humano`, () => {
    const rig = createAnimalRig(look, { phase: 1 });
    const g = rig.skinned.geometry;
    assert.ok(rig.skinned.isSkinnedMesh && rig.skinned.material === BODY_MAT);
    assert.ok(g.index.count / 3 <= 400, `triângulos: ${g.index.count / 3}`);
    for (const attr of ['position', 'normal', 'color']) for (const v of g.attributes[attr].array) assert.ok(Number.isFinite(v), attr);
    for (let i = 0; i < g.attributes.position.count; i++) {
      let sum = 0; for (let k = 0; k < 4; k++) sum += g.attributes.skinWeight.getComponent(i, k);
      assert.ok(Math.abs(sum - 1) < 1e-5, `peso do vértice ${i}`);
    }
    assert.equal(rig.skinned.skeleton.bones.length, 8);
    rig.dispose();
  });

  test(`11.6 P3: ${nome}: em pé, andando, sentado e deitado o animal toca o chão (e não afunda nem flutua)`, () => {
    const rig = createAnimalRig(look, { phase: 0 });
    for (const p of ['idle', 'walk', 'sit', 'lie']) {
      for (let i = 0; i < 60; i++) { rig.setAnimation(p, { speed: 1.6, moved: p === 'walk' ? 0.03 : 0 }); rig.update(1 / 30, i / 30); }
      rig.object3d.updateMatrixWorld(true); rig.skinned.computeBoundingBox();
      const baixo = rig.skinned.boundingBox.min.y + rig.object3d.position.y, alto = rig.skinned.boundingBox.max.y + rig.object3d.position.y;
      assert.ok(baixo > -0.02 && baixo < 0.06, `${p}: ponto mais baixo a ${baixo.toFixed(3)} m`);
      assert.ok(alto > 0.2 && alto < 0.85, `${p}: altura ${alto.toFixed(3)} m`);
      assert.equal(rig.posture, p);
    }
    rig.setAnimation('juggle'); rig.update(0.1, 2); assert.equal(rig.posture, 'idle', 'posturas de gente viram em pé');
    rig.setAnimation('sitSeat'); rig.update(0.1, 2); assert.equal(rig.posture, 'sit');
    rig.dispose();
  });
}

test('11.6 P3: andar move as patas em oposição e o ciclo avança com a distância, não com o tempo', () => {
  const rig = createAnimalRig(LOOKS.cao, { phase: 0 }), bone = (n) => rig.bones.find((b) => b.name === n);
  const amostra = (moved) => { const r = []; for (let i = 0; i < 40; i++) { rig.setAnimation('walk', { speed: 1.6, moved }); rig.update(1 / 30, i / 30); r.push([bone('legFL').rotation.x, bone('legFR').rotation.x]); } return r; };
  const parado = amostra(0), andando = amostra(0.04);
  const amp = (r, k) => Math.max(...r.map((x) => x[k])) - Math.min(...r.map((x) => x[k]));
  assert.ok(amp(andando, 0) > 0.5, 'pata dianteira balança andando');
  assert.ok(amp(parado.slice(20), 0) < 0.05, 'parado no lugar não anda no ar');
  const oposta = andando.slice(10).filter(([a, b]) => Math.abs(a) > 0.2 && a * b < 0).length;
  assert.ok(oposta > 10, 'patas dianteiras em oposição');
  rig.dispose();
});

test('11.6 P3: o animal não bloqueia: troca de LOD e dispose não deixam lixo', () => {
  const rig = createAnimalRig(LOOKS.gato); rig.setLOD(1); rig.setAnimation('idle'); for (let i = 0; i < 30; i++) rig.update(1 / 60, i / 60);
  rig.setLOD(0); rig.update(0.05, 1);
  const grupo = rig.object3d; rig.dispose();
  assert.equal(grupo.parent, null);
});
