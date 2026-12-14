import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createState } from '../src/core/state.js';
import { addItem, count, useItem } from '../src/inventory/inventory.js';
import { createRelationship, remember, trustOf, band } from '../src/npc/relationship.js';
import { tickNeeds, movementLimits, explainHealthLoss } from '../src/needs/needs.js';
import { efeitos, dependencia, avisoFissura, alterado, cheiraMaconha, visual } from '../src/needs/substances.js';
import { SUBST } from '../src/needs/config.js';
import { RECIPES } from '../src/crafting/recipes.js';
import { openFigurante, chooseFigurante } from '../src/npc/figurante.js';
import { openConversation } from '../src/npc/dialogue.js';
import { slotAt } from '../src/npc/schedule.js';
import { rafa } from '../src/npc/data/figurantes/lapa.js';
import vao from '../src/missions/vao.js';
import kelly from '../src/npc/data/kelly.js';
import cida from '../src/npc/data/cida.js';
import bia from '../src/npc/data/bia.js';
import jorge from '../src/npc/data/jorge.js';
import neide from '../src/npc/data/neide.js';
import { ALL_NPCS } from '../src/npc/index.js';

// 11.7a V4: maconha e cocaína. Ondas, custo, dependência, risco com aviso antes, Rafa e reações. Plano: docs/PLANO_11.7a.md (D5 a D8).
const at = (h, day = 1) => (day - 1) * 1440 + h * 60;
const novo = (t = at(22)) => { const s = createState(1); s.time = t; s.needs = { sede: 80, fome: 80, energia: 60, saude: 100 };
  s.npcs = { kelly: { rel: createRelationship() }, cida: { rel: createRelationship() }, bia: { rel: createRelationship() }, rafa: { rel: createRelationship() } }; return s; };
/** Passa `h` horas em passos de 15 min (a mesma conta de sleep/passTime). `ctx` como em tickNeeds. */
const passa = (s, h, ctx = {}) => { for (let k = 0; k < h * 4; k++) { tickNeeds(s, 0.25, ctx); s.time += 15; } };
const soma = (n) => n.sede + n.fome + n.energia + n.saude;

test('Baseado: 2 h de onda (mais devagar, tela quente), depois 3 h de larica; some depois', () => {
  const s = novo(); addItem(s.inventory, 'baseado', 2);
  const r = useItem(s, 'baseado'); assert.ok(r.ok && /Fumou/.test(r.text) && !/\(\)/.test(r.text));
  assert.equal(count(s.inventory, 'baseado'), 1);
  let e = efeitos(s); assert.equal(e.speedMult, SUBST.maconha.speedMult); assert.equal(e.tint, 'maconha'); assert.equal(e.sleepBonus, 2);
  assert.ok(Math.abs(movementLimits(s).speedMult - 0.9) < 1e-9);
  s.time += 150; e = efeitos(s); assert.equal(e.speedMult, 1); assert.equal(e.fomeMult, SUBST.maconha.laricaFomeMult); assert.equal(e.tint, '');
  assert.ok(/larica/.test(avisoFissura(s).text), 'avisa a larica'); assert.equal(avisoFissura(s), null, 'uma vez só');
  s.time += 4 * 60; e = efeitos(s); assert.equal(e.fomeMult, 1);
  assert.equal(dependencia(s, 'maconha'), 0, 'dependência de maconha não é modelada');
});

test('Cocaína: +35 de energia na hora, corre cansado e sem fome por 40 min; depois 4 h de queda custam energia e saúde (causa "cocaína")', () => {
  const s = novo(); s.needs.energia = 10; addItem(s.inventory, 'papelote', 1);
  assert.equal(movementLimits(s).canRun, false);
  const r = useItem(s, 'papelote'); assert.ok(r.ok && /Cheirou/.test(r.text)); assert.equal(s.needs.energia, 45);
  let e = efeitos(s); assert.equal(e.canRun, true); assert.equal(e.fomeMult, 0); assert.equal(e.fov, 5); assert.equal(e.tint, 'coca');
  assert.equal(movementLimits(s).canRun, true);
  assert.equal(visual(s).fov, 5);
  s.time += 50; e = efeitos(s); assert.equal(e.canRun, false); assert.equal(e.tint, 'queda'); assert.ok(e.driftEnergia < 0 && e.driftSaude < 0);
  assert.ok(/corpo cobra/.test(avisoFissura(s).text), 'avisa a queda');
  const saude0 = s.needs.saude; passa(s, 4);
  assert.ok(saude0 - s.needs.saude >= 3, 'a queda cobra saúde: ' + (saude0 - s.needs.saude));
  assert.ok(s.health.causes.cocaina > 2); assert.ok(/cocaína/.test(explainHealthLoss(s)));
});

test('Custo líquido: em 12 h, maconha e cocaína nunca deixam a pessoa melhor do que sem usar (acordada e dormindo)', () => {
  for (const [item, dormindo] of [['baseado', false], ['baseado', true], ['papelote', false], ['papelote', true]]) {
    const dia = (usa) => { const s = novo(at(20)); s.needs = { sede: 80, fome: 80, energia: 50, saude: 100 }; addItem(s.inventory, item, 1); if (usa) useItem(s, item);
      passa(s, 12, dormindo ? { resting: 'dormindo', place: 'abrigo' } : {}); return s.needs; };
    const com = dia(true), sem = dia(false);
    assert.ok(soma(com) <= soma(sem) + 1e-6, `${item}${dormindo ? ' dormindo' : ''}: com ${soma(com).toFixed(1)} × sem ${soma(sem).toFixed(1)}`);
  }
});

test('Cocaína: segunda dose em menos de 2 h pede confirmação e custa 15 de saúde; terceira em 4 h desmaia; o aviso expira', () => {
  const s = novo(); addItem(s.inventory, 'papelote', 3);
  assert.ok(useItem(s, 'papelote').ok);
  const aviso = useItem(s, 'papelote'); assert.equal(aviso.ok, false); assert.ok(/coração/.test(aviso.text)); assert.equal(count(s.inventory, 'papelote'), 2, 'o aviso não gasta o item');
  s.time += 30; const conf = useItem(s, 'papelote'); assert.equal(conf.ok, false, 'aviso expirou (20 min): avisa de novo');
  const saude = s.needs.saude; const ok = useItem(s, 'papelote'); assert.ok(ok.ok && /arrepende/.test(ok.text));
  assert.ok(Math.abs((saude - s.needs.saude) - 15) < 0.01, 'perde 15');
  s.time += 10; const t = useItem(s, 'papelote'); assert.equal(t.ok, false); assert.ok(/desmaiar/.test(t.text));
  addItem(s.inventory, 'papelote', 1);
  const fim = useItem(s, 'papelote'); assert.ok(fim.ok); assert.equal(s.needs.saude, 0, 'saúde zera: o jogo desmaia (faint) e explica a causa');
  assert.ok(/cocaína/.test(explainHealthLoss(s)));
});

test('Cocaína: dependência sobe 25 por uso, passa de 40 com duas, dá fissura (aviso com CAPS AD) de 6 h a 24 h e cai com os dias', () => {
  const s = novo(); addItem(s.inventory, 'papelote', 2);
  useItem(s, 'papelote'); s.time += 150; useItem(s, 'papelote'); useItem(s, 'papelote');
  assert.ok(dependencia(s, 'cocaina') > SUBST.cocaina.fissuraDep, 'dependência ' + dependencia(s, 'cocaina'));
  s.time += 7 * 60; const e = efeitos(s); assert.equal(e.energiaMult, SUBST.cocaina.fissuraEnergyMult);
  const msgs = [avisoFissura(s), avisoFissura(s)].filter(Boolean); assert.ok(msgs.some((m) => /CAPS AD/.test(m.text)), 'aviso da fissura menciona o CAPS AD');
  s.time += 20 * 60; assert.equal(efeitos(s).energiaMult, 1, 'depois de 24 h sem usar a fissura acaba');
  s.time += 10 * 1440; assert.equal(dependencia(s, 'cocaina'), 0);
});

test('Reações: Kelly não deixa entrar alterado; Dona Cida comenta o cheiro, sem mudar a confiança; amiga fala do CAPS AD', () => {
  const s = novo(at(14)); addItem(s.inventory, 'papelote', 1); useItem(s, 'papelote');
  assert.ok(alterado(s));
  const ctxK = { npc: { rel: s.npcs.kelly.rel, slot: {} }, profile: kelly, state: s, now: s.time };
  const pedir = vao.choose(ctxK, 'm:vao:pedir'); assert.ok(/alterado/.test(pedir.line)); assert.ok(!s.world.permissoes['vao-kelly']);
  s.world.permissoes['vao-kelly'] = { noite: Math.floor((s.time - 720) / 1440) }; s.time = at(23);
  s.subst.cocaina.last = s.time - 60; s.time += 0;
  const c = vao.canSleep(s, 'vao-kelly'); assert.equal(c.ok, false); assert.ok(/alterado/.test(c.text)); assert.ok(!s.world.permissoes['vao-kelly'], 'licença cai');
  s.time = at(30); assert.ok(!alterado(s), 'passadas 6 h não está mais alterado');

  const m = novo(at(9)); addItem(m.inventory, 'baseado', 1); useItem(m, 'baseado'); assert.ok(cheiraMaconha(m));
  const ctxC = { npc: { rel: m.npcs.cida.rel, slot: slotAt(cida.agenda, m.time) }, profile: cida, state: m, now: m.time };
  const antes = trustOf(m.npcs.cida.rel, cida, m.time);
  const v = openConversation(ctxC); assert.ok(/cheiro|barraca/i.test(v.line));
  assert.equal(trustOf(m.npcs.cida.rel, cida, m.time), antes, 'só fala; não pesa');
  assert.ok(!/cheiro/i.test(openConversation(ctxC).line), 'só uma vez por dia');
  m.time += 8 * 60; assert.ok(!cheiraMaconha(m));

  const d = novo(at(10)); d.subst = { cocaina: { dep: 60, last: d.time, doses: [], usos: 3 } };
  remember(d.npcs.bia.rel, bia, 'ajudou', d.time); remember(d.npcs.bia.rel, bia, 'ajudou', d.time);
  assert.equal(band(trustOf(d.npcs.bia.rel, bia, d.time)), 'amigo');
  const caps = openConversation({ npc: { rel: d.npcs.bia.rel, slot: slotAt(bia.agenda, d.time) }, profile: bia, state: d, now: d.time }); assert.ok(/CAPS AD/.test(caps.line));
  const n = novo(at(10)); n.subst = { cocaina: { dep: 60, last: n.time, doses: [], usos: 3 } };
  const neutro = openConversation({ npc: { rel: n.npcs.bia.rel, slot: slotAt(bia.agenda, n.time) }, profile: bia, state: n, now: n.time }); assert.ok(!/CAPS AD/.test(neutro.line), 'sem confiança ela não se mete');
  assert.ok(/CAPS AD/.test(neide.lines.caps[0]));
});

test('Rafa: só à noite na Lapa; só oferece depois de perguntar; baseado de graça uma vez por noite; primeira dose uma vez; depois R$ 20', () => {
  assert.equal(slotAt(rafa.agenda, at(14)).hidden, true);
  for (const h of [22.5, 23.5, 1, 2.5]) { const sl = slotAt(rafa.agenda, at(h)); assert.ok(!sl.hidden, 'visível às ' + h); }
  assert.ok(!rafa.lines.bio && !/rua|morador/i.test(rafa.bio), 'não é morador de rua');
  const s = novo(at(23)); s.money = 5000; const rel = createRelationship();
  const c = { npc: { rel, slot: slotAt(rafa.agenda, s.time) }, profile: rafa, state: s, now: s.time };
  const abre = openFigurante(c); assert.ok(!abre.options.some((o) => /baseado|primeira|papelote/i.test(o.id + o.label)), 'não oferece de cara');
  const lista = chooseFigurante(c, 'comprar'); assert.ok(/não aconselho/.test(lista.line));
  assert.ok(lista.options.some((o) => o.id === 'baseado' && !o.disabled)); assert.ok(lista.options.some((o) => o.id === 'primeira'));
  assert.ok(/R\$ 20,00/.test(lista.options[0].label), 'o papelote custa R$ 20');
  let r = chooseFigurante(c, 'baseado'); assert.equal(count(s.inventory, 'baseado'), 1); assert.ok(/Recebeu: baseado/.test(r.hud));
  assert.ok(chooseFigurante(c, 'comprar').options.find((o) => o.id === 'baseado').disabled, 'um por noite');
  r = chooseFigurante(c, 'primeira'); assert.equal(count(s.inventory, 'papelote'), 1); assert.ok(/vinte/.test(r.line) || /vinte/.test(r.hud + r.line));
  assert.ok(!chooseFigurante(c, 'comprar').options.some((o) => o.id === 'primeira'), 'a primeira só uma vez');
  r = chooseFigurante(c, 'compra:0'); assert.equal(s.money, 3000); assert.equal(count(s.inventory, 'papelote'), 2);
  const cheia = novo(at(23)); for (let i = 0; i < 8; i++) addItem(cheia.inventory, 'garrafa_vazia', 3);
  assert.ok(chooseFigurante({ ...c, state: cheia }, 'comprar').options.find((o) => o.id === 'baseado').disabled, 'mochila cheia');
  const ofendido = createRelationship(); remember(ofendido, rafa, 'ofendeu', s.time); remember(ofendido, rafa, 'ofendeu', s.time);
  assert.ok(!openFigurante({ ...c, npc: { rel: ofendido, slot: c.npc.slot } }).options.some((o) => o.id === 'comprar'), 'desconfiado não vende');
});

test('Nada exige substância para progredir: receitas, trocas, missões e atividades não usam cigarro, baseado nem papelote', () => {
  const sub = ['cigarro', 'baseado', 'papelote'];
  for (const r of RECIPES) { for (const id of [...Object.keys(r.needs), r.gives]) assert.ok(!sub.includes(id), `receita ${r.id}`); }
  for (const p of ALL_NPCS) for (const t of p.trades || []) for (const id of [...Object.keys(t.give || {}), ...Object.keys(t.get || {})]) assert.ok(!sub.includes(id), `troca de ${p.id}`);
  assert.ok(!/cigarro|baseado|papelote/.test(JSON.stringify(jorge.help) + JSON.stringify(cida.help)), 'ajuda não depende');
  // o único uso é opcional: o convite da Kelly aceita cigarro, mas amiga deixa de graça (tests/vao.test.js)
  assert.ok(!sub.some((id) => /missions\/(noite|pochete)/.test(id)));
});

test('Ninguém em situação de rua usa ou vende por padrão (Tônico, Rosângela, catador, Bia, Jorge): só o Rafa oferece', () => {
  const todos = ALL_NPCS.filter((p) => p.oferece); assert.deepEqual(todos.map((p) => p.id), ['rafa']);
  for (const p of ALL_NPCS) if (p.id !== 'rafa') assert.ok(!/baseado|papelote|maconha|cocaína|pó\b/i.test(JSON.stringify(p.lines) + (p.bio || '')) || p.id === 'bia' || p.id === 'neide', p.id);
});
