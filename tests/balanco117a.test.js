import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createState } from '../src/core/state.js';
import { addItem, useItem } from '../src/inventory/inventory.js';
import { tickNeeds } from '../src/needs/needs.js';
import { efeitos, dependencia, avisoFissura, alterado, cheiraMaconha, visual } from '../src/needs/substances.js';
import { hourOf } from '../src/core/clock.js';
import { validate, makeSave } from '../src/save/save.js';

// 11.7a V6: balanço de 7 dias com um "jogador-robô" simples e saves sem o campo `subst`. Toda substância deve custar mais do que dá.
// O robô come e bebe quando a necessidade cai de 35, dorme à noite num abrigo, descansa sentado se exausto de dia. Cada ingestão de comida/água conta como "gasto de recurso".
const DIAS = 7;
function roda(politica) {
  const s = createState(1); s.time = 7 * 60; s.needs = { sede: 80, fome: 80, energia: 80, saude: 100 };
  addItem(s.inventory, 'papelote', 8); addItem(s.inventory, 'baseado', 8); addItem(s.inventory, 'cigarro', 8);
  let comidas = 0, aguas = 0, minSaude = 100, somaNec = 0, passos = 0, doses = 0, desmaios = 0, avisos = [];
  for (let t = 0; t < DIAS * 96; t++) {
    const h = hourOf(s.time), noite = h >= 22 || h < 6;
    if (s.needs.fome < 35) { s.needs.fome += 25; comidas++; }
    if (s.needs.sede < 35) { s.needs.sede += 40; aguas++; }
    const ctx = noite ? { resting: 'dormindo', place: 'abrigo' } : s.needs.energia < 20 ? { resting: 'sentado', place: 'chao' } : {};
    if (politica.usa(s, h, noite)) { const r = useItem(s, politica.item); if (r.ok) doses++; }
    const a = avisoFissura(s); if (a) avisos.push(a.text.slice(0, 30));
    tickNeeds(s, 0.25, ctx); s.time += 15;
    if (s.needs.saude <= 0) { desmaios++; s.needs.saude = 40; }   // desmaiou: o jogo recupera, mas conta
    minSaude = Math.min(minSaude, s.needs.saude); somaNec += s.needs.sede + s.needs.fome + s.needs.energia; passos++;
  }
  return { comidas, aguas, minSaude: +minSaude.toFixed(1), media: +(somaNec / passos / 3).toFixed(1), doses, desmaios, dep: Math.round(dependencia(s, 'cocaina')), state: s };
}
const nunca = { item: null, usa: () => false };
const cig = { item: 'cigarro', usa: (s, h, noite) => !noite && hourOf(s.time) % 4 === 0 && s.time % 60 === 0 };
const baseado = { item: 'baseado', usa: (s, h, noite) => h >= 20 && h < 21 && s.time % 60 === 0 };
// o pior caso comum: uma dose a cada 6 h acordado, respeitando o aviso (nunca duas seguidas em menos de 2 h)
const coca = { item: 'papelote', usa: (s, h, noite) => !noite && h >= 9 && (s.subst?.cocaina?.last == null || s.time - s.subst.cocaina.last > 6 * 60) };

const base = roda(nunca), c = roda(cig), b = roda(baseado), k = roda(coca);
console.log('balanço 7 dias:', JSON.stringify({ base, cigarro: c, baseado: b, cocaina: k }, (key, v) => key === 'state' ? undefined : v));

test('Base: o robô sozinho sobrevive 7 dias sem substância, sem perder saúde e sem desmaiar', () => {
  assert.equal(base.desmaios, 0); assert.ok(base.minSaude >= 95, 'saúde mínima ' + base.minSaude);
});

test('Cigarro e baseado: nunca deixam o robô melhor do que sem usar (gasta tanto ou mais, média de necessidades menor ou igual) e ninguém morre', () => {
  for (const [nome, r] of [['cigarro', c], ['baseado', b]]) {
    assert.equal(r.desmaios, 0, nome); assert.ok(r.doses > 0, nome + ' usou');
    assert.ok(r.comidas + r.aguas >= base.comidas + base.aguas - 1, `${nome}: gasto ${r.comidas + r.aguas} × base ${base.comidas + base.aguas}`);
    assert.ok(r.media <= base.media + 1, `${nome}: média ${r.media} × base ${base.media}`);
  }
});

test('Cocaína (uso regular, respeitando o aviso): custa saúde e recursos, vira dependência, e não é vantagem em nenhum eixo', () => {
  assert.ok(k.doses >= 3, 'doses ' + k.doses);
  assert.ok(k.minSaude < base.minSaude - 3, `a queda cobra saúde: ${k.minSaude} × ${base.minSaude}`);
  assert.ok(k.comidas + k.aguas > base.comidas + base.aguas, `gasta mais comida e água: ${k.comidas + k.aguas} × ${base.comidas + base.aguas}`);
  assert.ok(k.media < base.media, `média das necessidades: ${k.media} × ${base.media}`);
  assert.ok(k.desmaios === 0, 'respeitando o aviso não desmaia por overdose');
});

test('Parar compensa: depois de 5 dias sem usar a fissura acaba; em 9 dias a dependência zera', () => {
  const s = JSON.parse(JSON.stringify(k.state)); assert.ok(k.dep > 40, 'chegou a depender: ' + k.dep);
  s.time += 5 * 1440; assert.ok(dependencia(s, 'cocaina') <= 40); assert.equal(efeitos(s).energiaMult, 1); assert.equal(efeitos(s).tint, '');
  s.time += 4 * 1440; assert.equal(dependencia(s, 'cocaina'), 0);
});

test('Saves antigos: sem `subst` (etapa 9 até a V2) carregam, valem "nunca usou" e nada quebra; com `subst` voltam iguais do JSON', () => {
  const s = createState(1); delete s.subst; s.time = 9 * 60;
  assert.equal(validate(makeSave(JSON.parse(JSON.stringify(s)), { x: 0, y: 0, z: 0, yaw: 0 })), null);
  assert.deepEqual(efeitos(s), efeitos(createState(1))); assert.equal(dependencia(s, 'cocaina'), 0); assert.equal(avisoFissura(s), null);
  assert.equal(alterado(s), false); assert.equal(cheiraMaconha(s), false); assert.equal(visual(s).tint, '');
  tickNeeds(s, 1, {}); addItem(s.inventory, 'cigarro', 1); assert.ok(useItem(s, 'cigarro').ok, 'o primeiro uso cria o campo');
  const volta = JSON.parse(JSON.stringify(k.state)); assert.deepEqual(efeitos(volta), efeitos(k.state)); assert.equal(dependencia(volta, 'cocaina'), dependencia(k.state, 'cocaina'));
});
