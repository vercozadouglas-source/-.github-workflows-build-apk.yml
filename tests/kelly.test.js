import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createState } from '../src/core/state.js';
import { slotAt } from '../src/npc/schedule.js';
import { findPath, NODES } from '../src/world/navgraph.js';
import { createRelationship, trustOf, band } from '../src/npc/relationship.js';
import { openConversation, choose } from '../src/npc/dialogue.js';
import { LAPA_NPCS } from '../src/npc/index.js';
import kelly from '../src/npc/data/kelly.js';

// 11.7a V2: Kelly. Plano em docs/PLANO_11.7a.md.
const at = (h, day = 1) => (day - 1) * 1440 + h * 60;
const ctxOf = (state, now) => ({ npc: { rel: state.npcs.kelly.rel, slot: slotAt(kelly.agenda, now) }, profile: kelly, state, now });
const novo = () => { const s = createState(); s.npcs = { kelly: { rel: createRelationship() } }; return s; };

test('Kelly: personagem completa na Lapa (não figurante), sem retrato provisório', () => {
  assert.ok(LAPA_NPCS.includes(kelly));
  assert.ok(!kelly.kind && !kelly.talk);
  assert.equal(kelly.gender, 'f');
  assert.ok(/27 anos/.test(kelly.bio));
});

test('Kelly: agenda de 24 h; dorme no vão de dia, almoça, descansa, conversa, trabalha à noite e volta antes do amanhecer', () => {
  for (let h = 0; h < 24; h += 0.25) assert.ok(slotAt(kelly.agenda, at(h)).spot, 'cobre ' + h);
  assert.equal(slotAt(kelly.agenda, at(8)).spot, 'vaoCama');
  assert.equal(slotAt(kelly.agenda, at(8)).pose, 'deitado');
  assert.equal(slotAt(kelly.agenda, at(13)).spot, 'barraca');
  assert.equal(slotAt(kelly.agenda, at(17)).spot, 'pracaC');
  assert.equal(slotAt(kelly.agenda, at(20)).spot, 'sinal');
  for (const h of [21.5, 23, 1, 3.5]) { const s = slotAt(kelly.agenda, at(h)); assert.equal(s.spot, 'esquina'); assert.ok(s.busy); }
  assert.equal(slotAt(kelly.agenda, at(4)).spot, 'vaoCama');
  assert.notEqual(slotAt(kelly.agenda, at(4)).pose, 'deitado');
});

test('Kelly: todos os lugares da agenda existem e ligam o vão ao resto da rua; a volta cabe na janela de 3h45 às 5h', () => {
  for (const s of kelly.agenda) { assert.ok(NODES[s.spot], 'nó ' + s.spot); assert.ok(findPath('pracaC', s.spot), 'caminho até ' + s.spot); }
  const rota = findPath('esquina', 'vaoCama');
  assert.ok(rota.includes('viaN') && rota.includes('vaoFresta'), rota.join('>'));
  let len = 0; for (let i = 1; i < rota.length; i++) len += Math.hypot(NODES[rota[i]].x - NODES[rota[i - 1]].x, NODES[rota[i]].z - NODES[rota[i - 1]].z);
  assert.ok(len / 1.15 <= (5 - 3.75) * 60, `volta ${Math.round(len / 1.15)} min cabe em 75 min`);
  const ida = findPath('vaoCama', 'barraca'); let l2 = 0; for (let i = 1; i < ida.length; i++) l2 += Math.hypot(NODES[ida[i]].x - NODES[ida[i - 1]].x, NODES[ida[i]].z - NODES[ida[i - 1]].z);
  assert.ok(l2 / 1.15 <= 3 * 60, 'chega à barraca ainda dentro da janela das 12h às 15h');
});

test('Kelly: dormindo no vão a conversa é de quem dorme; acordar custa confiança', () => {
  const s = novo(); const v = openConversation(ctxOf(s, at(8)));
  assert.deepEqual(v.options.map((o) => o.id), ['deixar', 'acordar']);
  const antes = trustOf(s.npcs.kelly.rel, kelly, at(8));
  choose(ctxOf(s, at(8)), 'acordar');
  assert.ok(trustOf(s.npcs.kelly.rel, kelly, at(8)) < antes);
});

test('Kelly trabalhando: atende curto e pede para voltar de dia; insistir na mesma noite é rondar e fica registrado', () => {
  const s = novo();
  const a = openConversation(ctxOf(s, at(23)));
  assert.deepEqual(a.options.map((o) => o.id), ['tchau']);
  assert.ok(/trabalhando/.test(a.line));
  assert.ok(!s.npcs.kelly.rel.flags.rondou, 'a primeira vez não é ronda');
  const b = openConversation(ctxOf(s, at(23.5)));
  assert.ok(/rondando/.test(b.line));
  assert.ok(s.npcs.kelly.rel.flags.rondou != null, 'a segunda vez na mesma noite é ronda');
  // noite seguinte: recomeça sem rancor automático
  const s2 = novo(); openConversation(ctxOf(s2, at(23))); openConversation(ctxOf(s2, at(2, 2)));
  assert.ok(s2.npcs.kelly.rel.flags.rondou != null, 'depois da meia-noite ainda é a mesma noite');
  const c = openConversation(ctxOf(s2, at(23, 2)));
  assert.ok(!/rondando/.test(c.line), 'noite seguinte recomeça');
});

test('Kelly de dia: conversa normal; ser grosso encerra; não há opção de sexo, droga ou pagamento', () => {
  const s = novo(); const v = openConversation(ctxOf(s, at(16)));
  const ids = v.options.map((o) => o.id);
  for (const id of ['cumprimentar', 'perguntar', 'pedir', 'grosso', 'tchau']) assert.ok(ids.includes(id), id);
  assert.ok(!v.options.some((o) => /sexo|droga|programa|pagar|comprar/i.test(o.label)));
  const r = choose(ctxOf(s, at(16)), 'grosso');
  assert.ok(r.end);
  assert.ok(band(trustOf(s.npcs.kelly.rel, kelly, at(16))) !== 'amigo');
});

test('Kelly: nenhuma fala descreve o trabalho dela de forma explícita', () => {
  const todas = JSON.stringify(kelly.lines) + kelly.bio;
  assert.ok(!/sexo|transa|cliente|michê|programa|prostitu|cama d/i.test(todas), 'texto sem referência explícita');
});
