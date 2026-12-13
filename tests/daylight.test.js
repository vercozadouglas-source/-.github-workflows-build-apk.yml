import { test } from 'node:test';
import assert from 'node:assert/strict';
import { daylightAt, luminance, KEYS, NIGHT_FLOOR } from '../src/world/daylight.js';
import { moonAt, sunDir, moonPhase, SYNODIC_DAYS, illumination } from '../src/world/celestial.js';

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

test('De dia só depende da hora (igual em qualquer dia e ritmo); à noite, o luar muda com a fase', () => {
  const strip = ({ moon, ...rest }) => rest;
  assert.deepEqual(strip(at(9.25, 1)), strip(at(9.25, 7)));
  assert.equal(KEYS[0].sky, KEYS[KEYS.length - 1].sky, 'meia-noite fecha o ciclo');
});

test('Lua: fase avança continuamente, ciclo de ~29,5 dias, nova→crescente→cheia→minguante', () => {
  const p0 = moonPhase(0), p1 = moonPhase(1440);
  assert.ok(Math.abs(p1 - p0 - 1 / SYNODIC_DAYS) < 1e-9, 'avança 1/29,53 por dia');
  assert.ok(Math.abs(moonPhase(SYNODIC_DAYS * 1440) - p0) < 1e-9, 'volta à mesma fase');
  assert.equal(illumination(0), 0); assert.equal(illumination(0.5), 1);
  assert.ok(Math.abs(illumination(0.25) - 0.5) < 1e-9);
  assert.equal(moonAt(0).name, 'crescente', 'jogo começa com Lua crescente');
  const names = new Set(); for (let d = 0; d < 30; d++) names.add(moonAt(d * 1440).name);
  assert.ok(names.size >= 7, [...names].join(', '));
});

test('Lua cheia fica oposta ao Sol (alta à meia-noite); Lua nova junto do Sol', () => {
  // acha um dia de Lua cheia e um de nova
  let full = 0, nova = 0;
  for (let m = 0; m < 30 * 1440; m += 60) { if (Math.abs(moonPhase(m) - 0.5) < Math.abs(moonPhase(full) - 0.5)) full = m; if (Math.min(moonPhase(m), 1 - moonPhase(m)) < Math.min(moonPhase(nova), 1 - moonPhase(nova))) nova = m; }
  const midnight = (m) => Math.floor(m / 1440) * 1440 + 24 * 60;
  const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
  assert.ok(moonAt(midnight(full)).dir[1] > 0.8, 'cheia alta à meia-noite');
  assert.ok(dot(moonAt(nova).dir, sunDir(nova)) > 0.97, 'nova junto do Sol');
  assert.ok(sunDir(12 * 60)[1] > 0.9 && sunDir(0)[1] < -0.9, 'Sol alto ao meio-dia, embaixo à meia-noite');
});

test('Luar: noite de Lua cheia um pouco mais clara que de Lua nova, sem passar do entardecer; a luz segue contínua', () => {
  let full = 0, nova = 0;
  for (let d = 0; d < 30; d++) { const m = d * 1440 + 24 * 60; const i = moonAt(m).illum * moonAt(m).up; if (i > moonAt(full).illum * moonAt(full).up) full = m; if (moonAt(m).illum < moonAt(nova).illum) nova = m; }
  const F = daylightAt(full), N = daylightAt(nova);
  assert.ok(F.hemi > N.hemi + 0.08, `cheia ${F.hemi} > nova ${N.hemi}`);
  assert.ok(N.hemi >= NIGHT_FLOOR, 'nova respeita o piso');
  assert.ok(F.hemi < daylightAt(18.3 * 60).hemi, 'cheia continua mais escura que o entardecer');
  let prev = daylightAt(full - 600);
  for (let m = full - 599; m < full + 600; m++) { const L = daylightAt(m); assert.ok(Math.abs(L.hemi - prev.hemi) < 0.03); prev = L; }
});

test('Luzes da cidade: apagadas de dia, acendem aos poucos ao anoitecer, metade das janelas apaga de madrugada, tudo apaga ao amanhecer', async () => {
  const { cityLightLevels } = await import('../src/world/daylight.js');
  const at2 = (h) => cityLightLevels(1440 + h * 60);
  for (const h of [7, 10, 12, 15, 17]) { assert.equal(at2(h).lamps, 0, `${h}h`); assert.equal(at2(h).windows, 0, `${h}h`); }
  assert.ok(at2(18.2).lamps > 0.2 && at2(18.2).lamps < 0.8, 'acendendo às 18h12');
  assert.equal(at2(20).lamps, 1); assert.equal(at2(21).windows, 1);
  assert.ok(Math.abs(at2(3).windows - 0.5) < 1e-9, 'madrugada: metade das janelas');
  assert.equal(at2(3).lamps, 1);
  assert.equal(at2(6.6).lamps, 0); assert.equal(at2(6.6).windows, 0);
  let prev = cityLightLevels(0);
  for (let m = 1; m <= 1440; m++) { const c = cityLightLevels(m); assert.ok(Math.abs(c.lamps - prev.lamps) < 0.03 && Math.abs(c.windows - prev.windows) < 0.03, `salto em ${m / 60}h`); prev = c; }
});

test('Postes registram a lâmpada e o chão; Lapa e Santa Teresa têm postes', async () => {
  const { REGIONS } = await import('../src/world/regions.js');
  const count = (def) => { let n = 0; const b = { box() {}, poi() {}, light(x, y, z, g) { assert.ok(y > g + 4); n++; } }; for (const s of def.sectors) s.build(b); return n; };
  assert.ok(count(REGIONS.lapa) >= 6, 'Lapa');
  assert.ok(count(REGIONS.santaTeresa) >= 6, 'Santa Teresa');
});
