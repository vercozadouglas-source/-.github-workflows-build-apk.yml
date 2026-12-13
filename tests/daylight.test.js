import { test } from 'node:test';
import assert from 'node:assert/strict';
import { daylightAt, luminance, KEYS, NIGHT_FLOOR } from '../src/world/daylight.js';

const at = (h, day = 1) => daylightAt((day - 1) * 1440 + h * 60);
const chan = (c) => [(c >> 16) & 255, (c >> 8) & 255, c & 255];
const dist = (a, b) => Math.max(...chan(a).map((v, i) => Math.abs(v - chan(b)[i])));

test('Ciclo contínuo: de minuto em minuto, sem saltos (cor, intensidade, direção), inclusive na virada do dia', () => {
  let prev = daylightAt(0);
  for (let m = 1; m <= 2 * 1440; m++) {
    const L = daylightAt(m);
    assert.ok(dist(L.sky, prev.sky) <= 6, `céu salta em ${m / 60}h`);
    assert.ok(dist(L.sun, prev.sun) <= 6, `sol salta em ${m / 60}h`);
    assert.ok(Math.abs(L.hemi - prev.hemi) < 0.03 && Math.abs(L.sunI - prev.sunI) < 0.03, `luz salta em ${m / 60}h`);
    assert.ok(Math.hypot(...L.dir.map((v, i) => v - prev.dir[i])) < 0.06, `direção salta em ${m / 60}h`);
    prev = L;
  }
});

test('Meio-dia mais claro que tarde, tarde que entardecer, e a noite é a mais escura, mas com piso de visibilidade', () => {
  const noon = at(12), tarde = at(15.5), dusk = at(18.3), night = at(23), dawn = at(6.3);
  assert.ok(noon.hemi > tarde.hemi && tarde.hemi > dusk.hemi && dusk.hemi > night.hemi);
  assert.ok(luminance(noon.sky) > luminance(night.sky) * 3);
  for (let h = 0; h < 24; h += 0.25) assert.ok(at(h).hemi >= NIGHT_FLOOR, `piso às ${h}h`);
  // amanhecer e entardecer quentes (mais vermelho que azul)
  for (const L of [dawn, at(17.4)]) { const [r, , b] = chan(L.sky); assert.ok(r > b + 40); }
  assert.equal(night.night, true); assert.equal(noon.night, false);
});

test('Sol nasce a leste, fica alto ao meio-dia, põe-se a oeste; à noite a luz vem do alto (luar)', () => {
  assert.ok(at(8).dir[0] > 0.3, 'manhã: leste (+x)');
  assert.ok(at(16).dir[0] < -0.3, 'tarde: oeste');
  assert.ok(at(12).dir[1] > at(8).dir[1] && at(12).dir[1] > at(16).dir[1], 'meio-dia mais alto');
  assert.ok(at(1).dir[1] > 0.7, 'luar alto');
  for (let h = 0; h < 24; h += 0.5) assert.ok(at(h).dir[1] > 0, `luz sempre de cima (${h}h)`);
});

test('Só depende da hora: igual em qualquer dia e em qualquer ritmo do tempo', () => {
  assert.deepEqual(at(9.25, 1), at(9.25, 7));
  assert.equal(KEYS[0].sky, KEYS[KEYS.length - 1].sky, 'meia-noite fecha o ciclo');
});
