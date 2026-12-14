// 11.2a: cobertura de nuvens e efeito na luz.
import test from 'node:test';
import assert from 'node:assert/strict';
import { baseCover, cloudCoverAt, garoaWeight, cloudyLight, grey, GAROA_COVER } from '../src/world/clouds.js';
import { daylightAt } from '../src/world/daylight.js';

test('cobertura fica entre 0 e 1, muda devagar e é igual ao recarregar', () => {
  let prev = baseCover(0), lo = 1, hi = 0;
  for (let t = 1; t < 1440 * 10; t++) {
    const c = baseCover(t);
    assert.ok(c >= 0 && c <= 1);
    assert.ok(Math.abs(c - prev) < 0.004, `salto em ${t}: ${prev} → ${c}`);
    lo = Math.min(lo, c); hi = Math.max(hi, c); prev = c;
  }
  assert.ok(hi - lo > 0.25, 'varia ao longo dos dias');
  assert.equal(baseCover(5000), baseCover(5000));
});

test('garoa fecha o céu antes de começar e abre no amanhecer', () => {
  const garoa = (d) => d === 1, sem = () => false, nunca = () => undefined;
  const at = (d, h) => (d - 1) * 1440 + h * 60;
  assert.equal(garoaWeight(at(1, 20), garoa), 0);
  assert.ok(garoaWeight(at(1, 21.2), garoa) > 0 && garoaWeight(at(1, 21.2), garoa) < 1);
  assert.equal(garoaWeight(at(1, 22), garoa), 1, 'fechado quando a garoa começa (22h)');
  assert.equal(garoaWeight(at(2, 3), garoa), 1);
  assert.equal(garoaWeight(at(2, 7), garoa), 0, 'aberto de manhã');
  assert.ok(cloudCoverAt(at(2, 2), garoa) >= GAROA_COVER);
  assert.equal(cloudCoverAt(at(2, 2), sem), baseCover(at(2, 2)));
  assert.equal(cloudCoverAt(at(1, 23), nunca), baseCover(at(1, 23)), 'garoa não sorteada conta como não');
  let prev = cloudCoverAt(at(1, 19), garoa);
  for (let t = at(1, 19); t < at(2, 8); t++) { const c = cloudCoverAt(t, garoa); assert.ok(Math.abs(c - prev) < 0.02); prev = c; }
});

test('céu fechado tira força do Sol mas mantém o cenário legível', () => {
  const L = daylightAt(12 * 60);
  assert.deepEqual(cloudyLight(L, 0.2), { ...L }, 'pouca nuvem não muda nada');
  const C = cloudyLight(L, 1);
  assert.ok(C.sunI < L.sunI * 0.5 && C.sunI > 0);
  assert.ok(C.hemi >= L.hemi, 'luz difusa não diminui');
  assert.equal(L.sunI, daylightAt(12 * 60).sunI, 'não altera o original');
  assert.equal(grey(0x336699, 0), 0x336699);
  const g = grey(0xff0000, 1); assert.equal((g >> 16) & 255, g & 255, 'cinza total');
});
