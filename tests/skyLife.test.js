// 11.3: quando aparecem pássaros e aviões (só visual).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { meanGap, createSkyLifeSchedule, KINDS } from '../src/world/skyLifeRules.js';

test('pássaros só de dia e sem chuva; mais no amanhecer e fim da tarde; urubus no meio do dia', () => {
  assert.equal(meanGap('passagem', { hour: 23 }), Infinity);
  assert.equal(meanGap('passagem', { hour: 3 }), Infinity);
  assert.equal(meanGap('passagem', { hour: 12, rain: 0.5 }), Infinity, 'na chuva/garoa nenhum pássaro');
  assert.ok(meanGap('passagem', { hour: 7 }) < meanGap('passagem', { hour: 12 }));
  assert.ok(meanGap('passagem', { hour: 17.5 }) < meanGap('passagem', { hour: 12 }));
  assert.ok(Number.isFinite(meanGap('urubus', { hour: 12 })));
  assert.equal(meanGap('urubus', { hour: 7 }), Infinity);
  assert.equal(meanGap('urubus', { hour: 12, cover: 0.8 }), Infinity);
});

test('avião de dia e de noite, some com o céu muito fechado', () => {
  assert.ok(Number.isFinite(meanGap('aviao', { hour: 23 })));
  assert.ok(Number.isFinite(meanGap('aviao', { hour: 12, rain: 1, cover: 0.8 })));
  assert.equal(meanGap('aviao', { hour: 12, cover: 0.95 }), Infinity);
});

test('raro: em 30 min reais, aparições perto do intervalo médio e nunca coladas', () => {
  let seed = 7; const rng = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  const s = createSkyLifeSchedule(rng), seen = Object.fromEntries(KINDS.map((k) => [k, []]));
  const ctx = { hour: 12, rain: 0, cover: 0.2 };
  for (let t = 0; t < 1800; t += 0.1) for (const k of s.tick(0.1, ctx)) seen[k].push(t);
  for (const k of KINDS) {
    const gap = meanGap(k, ctx), n = seen[k].length;
    assert.ok(n >= 1800 / gap * 0.5 && n <= 1800 / gap * 1.6, `${k}: ${n} em 30 min (média ${gap} s)`);
    for (let i = 1; i < n; i++) assert.ok(seen[k][i] - seen[k][i - 1] >= gap / 3 - 0.2, `${k} colados`);
  }
  const night = createSkyLifeSchedule(rng); let birds = 0;
  for (let t = 0; t < 600; t += 0.1) birds += night.tick(0.1, { hour: 22 }).filter((k) => k !== 'aviao').length;
  assert.equal(birds, 0, 'de noite nenhum pássaro');
  const busy = createSkyLifeSchedule(rng); let n = 0;
  for (let t = 0; t < 600; t += 0.1) n += busy.tick(0.1, ctx, () => true).length;
  assert.equal(n, 0, 'um bando/avião por vez');
});
