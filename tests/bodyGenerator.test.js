import './helpers/useThree.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import jorge from '../src/npc/data/jorge.js';
import { lookOf } from '../src/npc/view/looks.js';

const { createProceduralRig, BONES } = await import('../src/npc/view/rigs/procedural.js');

// 11.9b B1: gerador de corpo com parâmetros. O Seu Jorge (todos os parâmetros no padrão) tem de sair IDÊNTICO ao do piloto 11.9a.
const BASE = { skin: 0x7a4a30, top: 0x8f86c9, legs: 0x3f5f9a, extra: 0xd8cbb8, hair: 0x2a1a12, height: 1.62 };
const hashOf = (geo) => {
  const h = crypto.createHash('sha1');
  for (const n of ['position', 'normal', 'color', 'skinIndex', 'skinWeight']) h.update(Buffer.from(geo.attributes[n].array.buffer));
  h.update(Buffer.from(geo.index.array.buffer));
  return h.digest('hex');
};

test('11.9b B1: o Jorge sai idêntico ao do piloto (mesma geometria, cor e pesos; 1.498 triângulos)', () => {
  const rig = createProceduralRig(lookOf(jorge), { phase: 1 });
  const g = rig.skinned.geometry;
  assert.equal(g.index.count / 3, 1498);
  assert.equal(hashOf(g), '9f6eaf27a366652657692469fc9f778cd595fd1c');
  rig.dispose();
});

const VARIANTS = {
  'corpo feminino + avental + turbante': { body: { shoulder: 0.9, chest: 1.06, waist: 0.9, hip: 1.1 }, sleeve: 'curta', apron: 0xf0ece4, hat: 'turbante', hatColor: 0x6a8fd0, collar: false },
  'regata + cabelo crespo + mochila': { body: { shoulder: 0.88, chest: 1.04, waist: 0.88, hip: 1.04 }, sleeve: 'regata', hairStyle: 'crespo', bag: 'mochila', collar: false },
  'suspensório + cabelo curto': { sleeve: 'regata', suspenders: 0x3a332c, collar: false },
  'cabelo preso + tiracolo + avental': { sleeve: 'regata', hairStyle: 'preso', bag: 'tiracolo', apron: 0x5a8a4a, collar: false },
  'capuz + barba + saco de ráfia': { hat: 'capuz', beard: true, beardColor: 0x2a1e18, bag: true, collar: false },
};

for (const [name, extra] of Object.entries(VARIANTS)) {
  test(`11.9b B1: variante "${name}" cabe no orçamento (≤ 1.500 triângulos), pesos válidos, nada fora do corpo`, () => {
    const look = { ...BASE, ...extra };
    const rig = createProceduralRig(look, { phase: 0 });
    const g = rig.skinned.geometry, n = g.attributes.position.count;
    assert.ok(g.index.count / 3 <= 1500, `triângulos: ${g.index.count / 3}`);
    for (const attr of ['position', 'normal', 'color']) for (const v of g.attributes[attr].array) assert.ok(Number.isFinite(v), attr);
    for (let i = 0; i < n; i++) {
      let sum = 0;
      for (let k = 0; k < 4; k++) { sum += g.attributes.skinWeight.getComponent(i, k); assert.ok(g.attributes.skinIndex.getComponent(i, k) < BONES.length); }
      assert.ok(Math.abs(sum - 1) < 1e-5, `pesos do vértice ${i} somam ${sum}`);
    }
    g.computeBoundingBox();
    const bb = g.boundingBox, top = bb.max.y;
    assert.ok(bb.min.y > -0.01 && bb.min.y < 0.05, `pé no chão: ${bb.min.y}`);
    assert.ok(top > look.height * 0.97 && top < look.height * 1.12, `altura ${top} para ${look.height}`);
    assert.ok(bb.max.x < 0.5 && bb.min.x > -0.5 && bb.max.z < 0.5 && bb.min.z > -0.5, 'largura razoável');
    assert.equal(rig.skinned.skeleton.bones.length, BONES.length);
    rig.dispose();
  });
}

test('11.9b B1: os parâmetros mudam o corpo (e só quando pedidos)', () => {
  const base = hashOf(createProceduralRig({ ...BASE }).skinned.geometry);
  assert.equal(hashOf(createProceduralRig({ ...BASE, body: {} }).skinned.geometry), base, 'body vazio = padrão');
  for (const [name, extra] of Object.entries(VARIANTS)) assert.notEqual(hashOf(createProceduralRig({ ...BASE, ...extra }).skinned.geometry), base, name);
  assert.notEqual(hashOf(createProceduralRig({ ...BASE, sleeve: 'curta' }).skinned.geometry), base, 'manga curta muda a cor do braço');
});
