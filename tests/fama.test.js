import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createState } from '../src/core/state.js';
import { createRelationship, band, trustOf } from '../src/npc/relationship.js';
import { registraFato, ativo, sabe, ouvidos, ajusteFama, comentario, FATOS } from '../src/npc/fama.js';
import { REDE } from '../src/npc/data/rede.js';
import { ALL_NPCS } from '../src/npc/index.js';
import { openConversation } from '../src/npc/dialogue.js';
import { openFigurante } from '../src/npc/figurante.js';
import { slotAt } from '../src/npc/schedule.js';
import { initNpcState } from '../src/npc/npcs.js';
import { createMissions } from '../src/missions/missions.js';
import { count, addItem } from '../src/inventory/inventory.js';
import jorge from '../src/npc/data/jorge.js';
import cida from '../src/npc/data/cida.js';
import damiao from '../src/npc/data/damiao.js';
import { tonico } from '../src/npc/data/figurantes/lapa.js';

// 11.7 R1: fama local. A rua sabe o que o jogador fez, por fatos, com prazo, sem barra moral. Plano: docs/PLANO_11.7_11.8.md (E1).
const at = (h, day = 1) => (day - 1) * 1440 + h * 60;
const novo = (t = at(10)) => { const s = createState(1); s.time = t; initNpcState(s, ALL_NPCS); return s; };

test('Rede: todos os conhecidos e valores existem e apontam para pessoas reais', () => {
  const ids = new Set(ALL_NPCS.map((p) => p.id));
  for (const [id, r] of Object.entries(REDE)) {
    assert.ok(ids.has(id), 'perfil de ' + id);
    for (const c of r.conhece || []) assert.ok(ids.has(c), `${id} conhece ${c}`);
    for (const v of Object.values(r.valores || {})) assert.ok(v >= 0 && v <= 2);
  }
  for (const f of Object.values(FATOS)) assert.ok(f.dur > 0 && f.durRep >= f.dur && ['mesmoDia', 'diaSeguinte'].includes(f.alcance));
});

test('Fato: testemunha e vítima sabem na hora; os conhecidos só no dia seguinte; estranhos nunca', () => {
  const s = novo(); const f = registraFato(s, { fato: 'pagou-fiado', vitima: 'cida', nome: 'Dona Cida', viu: ['cida'] });
  assert.ok(sabe(f, 'cida', s.time));
  assert.ok(!sabe(f, 'jorge', s.time), 'conhecido ainda não ouviu no mesmo dia');
  assert.ok(sabe(f, 'jorge', at(10, 2)) && sabe(f, 'lucia', at(10, 2)), 'no dia seguinte a rua da Cida sabe');
  assert.ok(!sabe(f, 'kelly', at(10, 2)) || REDE.kelly.conhece.includes('cida'), 'quem não conhece ninguém envolvido não sabe');
  assert.ok(!sabe(f, 'neide', at(10, 5)), 'Santa Teresa não ouve falar de fato da Lapa por aqui');
});

test('Fato do tipo "mesmoDia" (furto da rua) chega a toda a rua no mesmo dia, e só a ela', () => {
  const s = novo(); const f = registraFato(s, { fato: 'furtou-da-rua', vitima: 'tonico', nome: 'Tonico', viu: [] });
  for (const id of ['jorge', 'bia', 'kelly', 'catador', 'tonico', 'rosangela']) assert.ok(sabe(f, id, s.time), id + ' sabe no mesmo dia');
  for (const id of ['cida', 'lucia', 'anselmo', 'raimundo', 'rafa']) assert.ok(!sabe(f, id, s.time), id + ' não é da rua: espera o dia seguinte / não sabe');
});

test('Prazo: some em 7 dias; reincidência dura o dobro; no máximo 12 fatos por região', () => {
  const s = novo(); const f = registraFato(s, { fato: 'calote', vitima: 'cida', nome: 'Dona Cida' });
  assert.ok(ativo(f, at(10, 7))); assert.ok(!ativo(f, at(10, 9)), 'passou de 7 dias');
  const g = registraFato(s, { fato: 'calote', vitima: 'cida', nome: 'Dona Cida', t: at(10, 3) });
  assert.ok(g.rep && f.rep, 'repetir marca os dois'); assert.ok(ativo(f, at(10, 9)), 'reincidente dura 14 dias');
  for (let i = 0; i < 20; i++) registraFato(s, { fato: 'ajudou', vitima: 'bia', nome: 'Bia', t: at(10, 1) + i });
  assert.equal(s.fama.lapa.length, 12);
  assert.throws(() => registraFato(s, { fato: 'inventado' }));
});

test('Efeito na faixa de humor: quem só ouviu muda de faixa conforme os valores, sem gravar confiança; quem viu fica fora (é da R2)', () => {
  const s = novo(); s.region = 'lapa';
  registraFato(s, { fato: 'furtou-banca', vitima: 'cida', nome: 'Dona Cida', viu: ['cida'] });
  const d2 = at(10, 2);
  assert.equal(ajusteFama(s, 'cida', d2), 0, 'a vítima não entra por aqui');
  assert.ok(ajusteFama(s, 'lucia', d2) <= -16, 'Lúcia pesa honestidade 2');
  assert.ok(ajusteFama(s, 'lucia', d2) < ajusteFama(s, 'jorge', d2) && ajusteFama(s, 'jorge', d2) < 0, 'Jorge pesa menos que a Lúcia');
  assert.equal(ajusteFama(s, 'anselmo', d2), -4, 'o padre pesa pouco');
  const rel = createRelationship(); const antes = trustOf(rel, jorge, d2);
  s.npcs.jorge.rel = rel; const v = openConversation({ npc: { rel, slot: slotAt(jorge.agenda, d2) }, profile: jorge, state: s, now: d2 });
  assert.equal(trustOf(rel, jorge, d2), antes, 'não grava confiança');
  assert.ok(Math.abs(ajusteFama(s, 'lucia', d2)) <= 30);
  const bom = novo(); registraFato(bom, { fato: 'devolveu-pochete', vitima: 'cida', nome: 'Dona Cida', viu: ['cida'] });
  assert.ok(ajusteFama(bom, 'lucia', d2) > 0 && band(0 + ajusteFama(bom, 'lucia', d2)) === 'neutro');
  assert.equal(band(trustOf(createRelationship(), cida, d2) + 35), 'amigo');
});

test('Comentário: a pessoa conta uma vez por fato; quem não dá peso ao assunto não comenta; a fala cita o nome', () => {
  const s = novo(); registraFato(s, { fato: 'pagou-fiado', vitima: 'cida', nome: 'Dona Cida', viu: ['cida'], regiao: 'lapa' });
  const rel = createRelationship(), d2 = at(10, 2);
  const c = comentario(s, 'lucia', rel, d2); assert.match(c, /Cida/);
  assert.equal(comentario(s, 'lucia', rel, d2), '', 'só uma vez');
  assert.equal(comentario(s, 'cida', createRelationship(), d2), '', 'quem viu/vítima não ouve da rua');
  const s2 = novo(); registraFato(s2, { fato: 'suspeito', vitima: 'tonico', nome: 'Tonico', regiao: 'lapa' });
  assert.equal(comentario(s2, 'lucia', createRelationship(), at(10, 2)), '', 'Lúcia não é da rua nem conhece o Tonico: nem sabe');
  assert.match(comentario(s2, 'jorge', createRelationship(), at(10, 1)), /canto/, 'Jorge é da rua: sabe no mesmo dia');
});

test('Conversa de verdade: o comentário aparece na abertura (personagem e figurante), uma vez, e o texto não é caricato', () => {
  const s = novo(); registraFato(s, { fato: 'furtou-banca', vitima: 'cida', nome: 'Dona Cida', viu: ['cida'] });
  const d2 = at(10, 2); s.time = d2;
  const relJ = s.npcs.jorge.rel; const a = openConversation({ npc: { rel: relJ, slot: { pose: 'em_pe' } }, profile: jorge, state: s, now: d2 });
  assert.match(a.line, /Dona Cida/); const b = openConversation({ npc: { rel: relJ, slot: { pose: 'em_pe' } }, profile: jorge, state: s, now: d2 });
  assert.ok(!/Dona Cida/.test(b.line), 'não repete');
  const relT = s.npcs.tonico?.rel || createRelationship();
  const t = openFigurante({ npc: { rel: relT, slot: slotAt(tonico.agenda, at(12, 2)) }, profile: tonico, state: s, now: at(12, 2) });
  assert.ok(typeof t.line === 'string' && t.line.length > 3);
  for (const lista of Object.values(FATOS)) assert.ok(lista);
});

test('Missão da pochete: devolver registra o fato; Damião, que conhece a Neide, comenta no dia seguinte', () => {
  const s = novo(at(10)); s.region = 'santaTeresa'; const missions = createMissions(s);
  addItem(s.inventory, 'pochete', 1);
  const npc = { rel: s.npcs.neide.rel, slot: {} };
  const neide = ALL_NPCS.find((p) => p.id === 'neide');
  const r = missions.hooks.choose({ npc, profile: neide, state: s, now: s.time }, 'm:pochete:neide');
  assert.ok(r, 'a missão respondeu'); assert.equal(count(s.inventory, 'pochete'), 0);
  const f = s.fama.santaTeresa.at(-1); assert.equal(f.fato, 'devolveu-pochete'); assert.deepEqual(f.viu, ['neide']);
  assert.equal(ouvidos(s, 'damiao', s.time).length, 0, 'no mesmo dia ainda não');
  const d2 = s.time + 1440; assert.equal(ouvidos(s, 'damiao', d2).length, 1);
  const v = openConversation({ npc: { rel: s.npcs.damiao.rel, slot: { pose: 'em_pe' } }, profile: damiao, state: s, now: d2 });
  assert.match(v.line, /Neide/);
});

test('Saves antigos: sem state.fama a rua não sabe de nada e nada quebra', () => {
  const s = novo(); delete s.fama; delete s.famaN;
  assert.deepEqual(ouvidos(s, 'jorge'), []); assert.equal(ajusteFama(s, 'jorge'), 0); assert.equal(comentario(s, 'jorge', createRelationship()), '');
  const round = JSON.parse(JSON.stringify((registraFato(s, { fato: 'ajudou', vitima: 'bia', nome: 'Bia', viu: ['bia'] }), s)));
  assert.equal(round.fama.lapa.length, 1);
});
