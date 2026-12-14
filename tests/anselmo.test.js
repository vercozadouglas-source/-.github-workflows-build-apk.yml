import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createState } from '../src/core/state.js';
import { count, addItem } from '../src/inventory/inventory.js';
import { createRelationship, remember } from '../src/npc/relationship.js';
import { openFigurante, chooseFigurante } from '../src/npc/figurante.js';
import { slotAt } from '../src/npc/schedule.js';
import { anselmo, LAPA_FIGURANTES } from '../src/npc/data/figurantes/lapa.js';
import { NODES } from '../src/world/navgraph.js';

// 11.7a V5: Padre Anselmo (D9). Prega de manhã; quem conversa ouve outra coisa; pão no domingo. Provisório.
const at = (h, day = 1) => (day - 1) * 1440 + h * 60;
const ctx = (day, h, rel = createRelationship()) => { const s = createState(1); s.time = at(h, day); s.needs = { sede: 80, fome: 80, energia: 80, saude: 100 };
  return { npc: { rel, slot: slotAt(anselmo.agenda, s.time) }, profile: anselmo, state: s, now: s.time }; };

test('Anselmo: figurante falante da Lapa; prega na escadaria de manhã, descansa à tarde, some à noite; paradas existem no grafo', () => {
  assert.ok(LAPA_FIGURANTES.includes(anselmo)); assert.equal(anselmo.kind, 'figurante'); assert.notEqual(anselmo.talk, 'balao');
  const m = slotAt(anselmo.agenda, at(8)); assert.equal(m.spot, 'patamar'); assert.ok(!m.hidden); assert.match(m.act, /pregando/);
  assert.ok(!slotAt(anselmo.agenda, at(17)).hidden); assert.ok(slotAt(anselmo.agenda, at(22)).hidden); assert.ok(slotAt(anselmo.agenda, at(3)).hidden);
  for (const sl of anselmo.agenda) assert.ok(NODES[sl.spot], sl.spot);
});

test('Anselmo: o sermão é o começo, não a pessoa: quem conversa ouve dúvida e cansaço; o tom é de respeito (sem caricatura)', () => {
  const v = openFigurante(ctx(2, 8)); assert.match(v.line, /fim está próximo/);
  const tudo = JSON.stringify(anselmo.lines);
  assert.match(tudo, /duvido/); assert.match(tudo, /cansad/);
  assert.ok(!/bêbad|louco|maluc|pecador|inferno|queim/i.test(tudo), 'sem ridicularizar nem ameaçar');
  assert.ok(openFigurante(ctx(2, 17)).line.length > 10);
});

test('Anselmo: pão só no domingo (dia 7, 14…), um por domingo, de graça e sem exigir nada; desconfiado não recebe; mochila cheia desliga', () => {
  assert.ok(!openFigurante(ctx(2, 8)).options.some((o) => o.id === 'partilha'), 'fora do domingo não oferece');
  const c = ctx(7, 8); const o = openFigurante(c); assert.match(o.line, /domingo/i); assert.ok(o.options.some((x) => x.id === 'partilha' && !x.disabled));
  const r = chooseFigurante(c, 'partilha'); assert.equal(count(c.state.inventory, 'pao'), 1); assert.match(r.hud, /pão/i); assert.equal(c.state.money, createState(1).money, 'não cobra');
  assert.ok(chooseFigurante(c, 'cumprimentar').options.find((x) => x.id === 'partilha').disabled, 'um por domingo');
  assert.equal(chooseFigurante(c, 'partilha').line, 'Por hoje foi o que deu.'); assert.equal(count(c.state.inventory, 'pao'), 1);
  const outro = ctx(14, 8, c.npc.rel); assert.ok(chooseFigurante(outro, 'cumprimentar').options.find((x) => x.id === 'partilha' && !x.disabled), 'no domingo seguinte, de novo');
  const rel = createRelationship(); remember(rel, anselmo, 'ofendeu', at(8, 7)); remember(rel, anselmo, 'ofendeu', at(8, 7));
  assert.ok(!openFigurante(ctx(7, 8, rel)).options.some((x) => x.id === 'partilha'), 'desconfiado não recebe');
  const cheia = ctx(7, 8); for (let i = 0; i < 8; i++) addItem(cheia.state.inventory, 'garrafa_vazia', 3);
  assert.ok(openFigurante(cheia).options.find((x) => x.id === 'partilha')?.disabled !== false);
});

test('Anselmo: ser grosso tem consequência compreensível (ele não retalia: só fala)', () => {
  const c = ctx(2, 8); const r = chooseFigurante(c, 'grosso'); assert.ok(r.end); assert.match(r.line, /perdo|Paz/);
});
