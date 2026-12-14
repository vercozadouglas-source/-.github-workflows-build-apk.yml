import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createState } from '../src/core/state.js';
import { addItem, count, useItem } from '../src/inventory/inventory.js';
import { createRelationship, remember, trustOf, band } from '../src/npc/relationship.js';
import { tickNeeds } from '../src/needs/needs.js';
import { dependencia, efeitos, avisoFissura } from '../src/needs/substances.js';
import { SUBST } from '../src/needs/config.js';
import { SHOPS } from '../src/economy/config.js';
import { shopOffers, buy } from '../src/economy/money.js';
import { openFigurante, chooseFigurante } from '../src/npc/figurante.js';
import vao, { VAO, noiteDe } from '../src/missions/vao.js';
import kelly from '../src/npc/data/kelly.js';
import { lucia } from '../src/npc/data/figurantes/lapa.js';

// 11.7a V3: cigarro (item, efeitos, dependência, fissura), Lúcia vende, e o vão da Kelly (convite, licença por noite, ronda).
const at = (h, day = 1) => (day - 1) * 1440 + h * 60;
const novo = (t = at(14)) => { const s = createState(1); s.time = t; s.npcs = { kelly: { rel: createRelationship() } }; return s; };
const ctx = (s, extra = {}) => ({ npc: { rel: s.npcs.kelly.rel, slot: {} }, profile: kelly, state: s, now: s.time, ...extra });
const amigo = (s) => remember(s.npcs.kelly.rel, kelly, 'ajudou', s.time);   // +15 × 1,2 → 18; duas vezes passa de 30
const desconfiada = (s) => remember(s.npcs.kelly.rel, kelly, 'ofendeu', s.time);

test('Cigarro: efeito imediato custa saúde, soma dependência e deixa a fome mais lenta por 1 h', () => {
  const s = novo(); addItem(s.inventory, 'cigarro', 3);
  s.needs.energia = 50; s.needs.sede = 60; const saude0 = s.needs.saude;
  const r = useItem(s, 'cigarro');
  assert.ok(r.ok && /Fumou/.test(r.text));
  assert.equal(s.needs.energia, 54); assert.equal(s.needs.sede, 57);
  assert.ok(Math.abs(s.needs.saude - (saude0 - SUBST.cigarro.saude)) < 1e-9);
  assert.ok(s.health.causes.cigarro > 0, 'a causa aparece no desmaio');
  assert.equal(dependencia(s), SUBST.cigarro.dep);
  assert.equal(efeitos(s).fomeMult, SUBST.cigarro.fomeMult);
  const f0 = s.needs.fome; tickNeeds(s, 1, {});
  const comCigarro = f0 - s.needs.fome;
  s.time += 90; const f1 = s.needs.fome; tickNeeds(s, 1, {});   // passou a hora: fome volta ao normal
  assert.ok(comCigarro < f1 - s.needs.fome, `fome mais lenta (${comCigarro}) que a normal (${f1 - s.needs.fome})`);
});

test('Cigarro: dependência acima de 30 dá fissura depois de 8 h (avisada antes) e some em dias; nada é necessário para progredir', () => {
  const s = novo(); addItem(s.inventory, 'cigarro', 10);
  for (let i = 0; i < 6; i++) useItem(s, 'cigarro');
  assert.ok(dependencia(s) > SUBST.cigarro.fissuraDep);
  assert.equal(avisoFissura(s), null, 'logo depois de fumar não há aviso');
  s.time += 9 * 60;
  assert.equal(efeitos(s).energiaMult, SUBST.cigarro.fissuraEnergyMult);
  const e0 = s.needs.energia; tickNeeds(s, 1, {}); const perda = e0 - s.needs.energia;
  const s2 = novo(); const e1 = s2.needs.energia; tickNeeds(s2, 1, {});
  assert.ok(perda > e1 - s2.needs.energia, 'fissura cansa mais');
  const aviso = avisoFissura(s); assert.ok(aviso && /vontade de fumar/.test(aviso.text));
  assert.equal(avisoFissura(s), null, 'avisa uma vez só');
  s.time += 4 * 1440;
  assert.equal(dependencia(s), 0, 'em ~3 dias sem fumar a dependência acaba');
  assert.equal(efeitos(s).energiaMult, 1);
  assert.equal(useItem(novo(), 'cigarro').ok, false, 'sem cigarro não usa');
});

test('Cigarro: um dia de jogo fumando tudo nunca fica melhor do que não fumar (custo líquido)', () => {
  const dia = (fuma) => { const s = novo(at(6)); addItem(s.inventory, 'cigarro', 3); s.needs = { sede: 80, fome: 80, energia: 80, saude: 100 };
    for (let h = 0; h < 18; h++) { if (fuma && h % 5 === 0 && count(s.inventory, 'cigarro')) useItem(s, 'cigarro'); tickNeeds(s, 1, {}); s.time += 60; }
    return s.needs; };
  const a = dia(true), b = dia(false);
  const soma = (n) => n.sede + n.fome + n.energia + n.saude;
  assert.ok(soma(a) <= soma(b) + 12 * 0.9, `fumando ${soma(a)} × sem fumar ${soma(b)}: só o ganho de energia curta, e a saúde cobra`);
  assert.ok(a.saude < b.saude + 1e-9);
});

test('Lúcia vende cigarro a R$ 1,00, até 3 por dia; a conversa dela ganha "Comprar"', () => {
  assert.deepEqual(SHOPS.lucia, [{ item: 'cigarro', price: 100, perDay: 3 }]);
  const s = novo(); s.money = 500; const rel = createRelationship();
  const profile = lucia;
  const c = { npc: { rel, slot: {} }, profile, state: s, now: s.time };
  assert.ok(openFigurante(c).options.some((o) => o.id === 'comprar'));
  const lista = chooseFigurante(c, 'comprar');
  assert.ok(/cigarro/i.test(lista.options[0].label) && /1,00/.test(lista.options[0].label));
  for (let i = 0; i < 3; i++) assert.ok(buy('lucia', s, rel.flags, 0).ok);
  assert.equal(count(s.inventory, 'cigarro'), 3);
  assert.equal(s.money, 200);
  assert.equal(buy('lucia', s, rel.flags, 0).ok, false, 'acabou por hoje');
  assert.equal(shopOffers('lucia', s, rel.flags)[0].why, 'Acabou por hoje');
  const c2 = { ...c, npc: { rel: createRelationship(), slot: {} } }; remember(c2.npc.rel, profile, 'ofendeu', s.time); remember(c2.npc.rel, profile, 'ofendeu', s.time);
  assert.ok(!openFigurante(c2).options.some((o) => o.id === 'comprar'), 'desconfiada não vende');
});

test('Vão: confiança neutra pede um cigarro; sem ele não entra; com ele, só nesta noite', () => {
  const s = novo(at(14));
  let o = vao.options(ctx(s)); assert.deepEqual(o.map((x) => x.id), ['m:vao:pedir']);
  const r = vao.choose(ctx(s), 'm:vao:pedir'); assert.ok(/cigarro/.test(r.line));
  o = vao.options(ctx(s)); assert.ok(o.some((x) => x.id === 'm:vao:cigarro' && x.disabled), 'sem cigarro: desabilitado');
  assert.equal(vao.canSleep(s, VAO).ok, false);
  addItem(s.inventory, 'cigarro', 1);
  o = vao.options(ctx(s)); assert.ok(o.find((x) => x.id === 'm:vao:cigarro' && !x.disabled));
  const ok = vao.choose(ctx(s), 'm:vao:cigarro'); assert.ok(ok.hud && /vão/.test(ok.hud));
  assert.equal(count(s.inventory, 'cigarro'), 0, 'o cigarro foi dado');
  assert.deepEqual(vao.options(ctx(s)), [], 'já combinado hoje');
  assert.equal(vao.canSleep(s, VAO).ok, false, 'às 14h ainda não: ela só sai às 21h');
  s.time = at(23); assert.equal(vao.canSleep(s, VAO).ok, true);
  s.time = at(3, 2); assert.equal(vao.canSleep(s, VAO).ok, true, 'madrugada da mesma noite');
  s.time = at(8, 2); assert.equal(vao.canSleep(s, VAO).ok, false, 'de manhã o vão é dela');
  s.time = at(23, 2); assert.equal(vao.canSleep(s, VAO).ok, false, 'a licença não vale para a noite seguinte');
});

test('Vão: amiga deixa de graça; desconfiada não deixa; outros lugares não são afetados', () => {
  const a = novo(at(15)); amigo(a); amigo(a); assert.equal(band(trustOf(a.npcs.kelly.rel, kelly, a.time)), 'amigo');
  const r = vao.choose(ctx(a), 'm:vao:pedir'); assert.ok(r.hud && /vão/.test(r.hud));
  a.time = at(22); assert.equal(vao.canSleep(a, VAO).ok, true);
  const d = novo(at(15)); desconfiada(d); desconfiada(d); assert.equal(band(trustOf(d.npcs.kelly.rel, kelly, d.time)), 'desconfiado');
  const nao = vao.choose(ctx(d), 'm:vao:pedir'); assert.ok(!d.world.permissoes[VAO] && /não/i.test(nao.line));
  assert.equal(vao.canSleep(a, 'abrigo-zinco').ok, true);
});

test('Vão: ronda na mesma noite derruba a licença; ronda de ontem nega o pedido de hoje; só a Kelly oferece o convite', () => {
  const s = novo(at(15)); amigo(s); amigo(s); vao.choose(ctx(s), 'm:vao:pedir');
  s.time = at(23); s.npcs.kelly.rel.flags.rondou = noiteDe(s.time);
  const c = vao.canSleep(s, VAO); assert.equal(c.ok, false); assert.ok(/rondando/.test(c.text));
  assert.ok(!s.world.permissoes[VAO], 'licença removida');
  const t = novo(at(15, 2)); amigo(t); amigo(t); t.npcs.kelly.rel.flags.rondou = noiteDe(at(15, 2)) - 1;
  assert.ok(/rondando/.test(vao.choose(ctx(t), 'm:vao:pedir').line)); assert.ok(!t.world.permissoes[VAO]);
  assert.deepEqual(vao.options({ ...ctx(s), profile: { id: 'jorge' } }), []);
  assert.deepEqual(vao.options(ctx(novo(at(23)))), [], 'à noite ela não está para conversa');
});

test('Vão: depois da noite, café quente, confiança de vizinha e a licença acaba; o texto não mostra nada explícito', () => {
  const s = novo(at(15)); amigo(s); amigo(s); vao.choose(ctx(s), 'm:vao:pedir');
  s.time = at(6, 2); s.needs.energia = 60; s.needs.sede = 50;
  const antes = trustOf(s.npcs.kelly.rel, kelly, s.time);
  const e = vao.afterSleep(s, { poiId: VAO, startedAt: at(23) });
  assert.ok(e && e.title === 'O vão da Kelly');
  assert.equal(s.needs.energia, 72); assert.equal(s.needs.sede, 54);
  assert.ok(trustOf(s.npcs.kelly.rel, kelly, s.time) > antes);
  assert.ok(!s.world.permissoes[VAO]);
  assert.equal(vao.afterSleep(s, { poiId: VAO, startedAt: at(23) }), null, 'sem licença não repete');
  assert.ok(!/sexo|transa|nua|cama d|pelad|prostitu|programa|cliente|dinheiro|pagou/i.test(e.text), 'sem referência explícita: ' + e.text);
  assert.ok(vao.journal(s).log.length >= 2);
  assert.equal(vao.afterSleep(s, { poiId: 'abrigo-zinco', startedAt: at(23) }), null);
});
