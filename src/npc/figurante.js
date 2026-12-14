import { hourOf, dayOf } from '../core/clock.js';
import { remember, trustOf, band, recentMemory, oncePerDay, doneToday } from './relationship.js';
import { ITEMS } from '../inventory/items.js';
import { SHOPS } from '../economy/config.js';
import { shopOffers, buy, fmtMoney, moneyOf } from '../economy/money.js';
import { addItem, room } from '../inventory/inventory.js';
import { ajusteFama, comentario } from './fama.js';

// Conversa curta de figurante (11.6, decisão D4). Mesmo `rel`, mesma memória e mesmo painel dos personagens; só o menu é menor.
// Sem retrato, sem troca, sem missão, sem ajuda em item. Falas por template local, escolhidas por papel, hora, chuva,
// estado do jogador e memória (ofensa / ajuda recente).
// ctx = { npc: { rel, slot }, profile, state, now, raining? }   →   view = { line, note, options, mood, end? }

function pick(npc, arr) {
  if (!arr?.length) return '';
  npc.rel.flags.n = ((npc.rel.flags.n || 0) + 1) % 997;
  return arr[npc.rel.flags.n % arr.length];
}
const moodOf = (ctx) => band(trustOf(ctx.npc.rel, ctx.profile, ctx.now) + ajusteFama(ctx.state, ctx.profile.id, ctx.now));   // 11.7 R1: fama ajusta só a faixa

function remark(ctx) {
  const n = ctx.state.needs, L = ctx.profile.lines.notaEstado || {};
  if (n.sede < 25) return L.sede || '';
  if (n.fome < 25) return L.fome || '';
  if (n.energia < 20) return L.energia || '';
  return '';
}

/** Fala do momento: chuva, depois a hora do dia (se o figurante tem uma frase para a hora). */
function contextual(ctx) {
  const L = ctx.profile.lines, h = hourOf(ctx.now);
  if (ctx.raining && L.chuva?.length) return pick(ctx.npc, L.chuva);
  const slot = (L.horario || []).find((s) => (s.from <= s.to ? h >= s.from && h < s.to : h >= s.from || h < s.to));
  return slot?.text || '';
}

const noiteDe = (t) => Math.floor((t - 720) / 1440);   // a "noite k" vai das 12h do dia k às 12h do dia seguinte
/** Ofertas de graça de quem tem `oferece` (Rafa, V4): um baseado por noite e a primeira dose uma única vez. */
function ofertas(ctx) {
  if (!ctx.profile.oferece) return [];
  const { npc, now, state } = ctx, o = [], cheia = room(state.inventory, 'baseado') < 1;
  o.push({ id: 'baseado', label: 'Aceitar um baseado (de graça, um por noite)', disabled: npc.rel.flags.baseadoNoite === noiteDe(now) || cheia });
  if (!npc.rel.flags.primeira) o.push({ id: 'primeira', label: 'Aceitar a primeira dose, que ele diz que é por conta dele', disabled: room(state.inventory, 'papelote') < 1 });
  return o;
}

/** Domingo = dia 7, 14… (o jogo não mostra calendário). O padre (V5) divide um pão por domingo com quem não o evita. */
const domingo = (now) => dayOf(now) % 7 === 0;
function partilha(ctx) {
  const d = ctx.profile.domingo;
  if (!d || !domingo(ctx.now) || moodOf(ctx) === 'desconfiado') return null;
  return { id: 'partilha', label: d.label, disabled: ctx.npc.rel.flags.partilhaDia === dayOf(ctx.now) || room(ctx.state.inventory, d.item) < 1 };
}

function options(ctx) {
  const { npc, now } = ctx, o = [];
  if (!doneToday(npc.rel, 'cump', now)) o.push({ id: 'cumprimentar', label: 'Cumprimentar' });
  o.push({ id: 'perguntar', label: 'Perguntar sobre o lugar' });
  if (SHOPS[ctx.profile.id] && moodOf(ctx) !== 'desconfiado') o.push({ id: 'comprar', label: ctx.profile.shopLabel || 'Comprar' });   // 11.7a: ambulante vende (Lúcia)
  const pt = partilha(ctx); if (pt) o.push(pt);
  o.push({ id: 'grosso', label: 'Ser grosso' });
  o.push({ id: 'tchau', label: 'Tchau' });
  return o;
}

export function openFigurante(ctx) {
  const { npc, profile, now } = ctx, L = profile.lines;
  const mem = recentMemory(npc.rel, now);
  let line;
  if (mem === 'ofensa') line = pick(npc, L.lembraOfensa);
  else if (mem === 'ajuda') line = pick(npc, L.lembraAjuda);
  else line = contextual(ctx) || pick(npc, L.greet[moodOf(ctx)]);
  if (partilha(ctx) && L.domingo) line += ' ' + pick(npc, L.domingo);
  const fama = comentario(ctx.state, profile.id, npc.rel, now); if (fama) line = fama + ' ' + line;   // 11.7 R1
  const r = remark(ctx);
  if (r) line += ' ' + r;
  return { line, note: npc.slot?.act ? `${profile.name} está ${npc.slot.act}.` : '', mood: moodOf(ctx), options: options(ctx) };
}

/** Transeunte (talk: 'balao'): UMA fala, mostrada num aviso que fecha sozinho. Chuva > hora > fala solta; sem memória e sem opções. */
export function balaoFigurante(ctx) {
  const L = ctx.profile.lines;
  return contextual(ctx) || pick(ctx.npc, L.balao) || '…';
}

export function chooseFigurante(ctx, id) {
  const { npc, profile, now } = ctx, L = profile.lines, rel = npc.rel;
  const next = (line) => ({ line, note: '', mood: moodOf(ctx), options: options(ctx) });
  if (id === 'cumprimentar') {
    if (oncePerDay(rel, 'cump', now)) remember(rel, profile, 'cumprimentou', now);
    return next(pick(npc, L.respCumprimento[moodOf(ctx)]));
  }
  if (id === 'perguntar') {
    if (oncePerDay(rel, 'perg', now)) remember(rel, profile, 'perguntou', now);
    return next(pick(npc, L.dicas));
  }
  if (id === 'comprar') {   // mesma loja dos personagens (src/economy/money.js), com limite por dia
    const offers = shopOffers(profile.id, ctx.state, rel.flags);
    return { line: L.vende || 'O que vai ser?', note: `Você tem ${fmtMoney(moneyOf(ctx.state))}.`, mood: moodOf(ctx),
      options: [...offers.map((q) => ({ id: 'compra:' + q.i, label: `${ITEMS[q.item].name}: ${fmtMoney(q.price)}${q.why ? ` (${q.why.toLowerCase()})` : ''}`, disabled: !!q.why })), ...ofertas(ctx), { id: 'voltar', label: 'Voltar' }] };
  }
  if (id === 'baseado' || id === 'primeira') {   // 11.7a V4: o que ele oferece de graça. Nunca insiste: só aparece aqui, depois de perguntar.
    const item = id === 'baseado' ? 'baseado' : 'papelote';
    if (room(ctx.state.inventory, item) < 1) return next('Tua mochila tá cheia.');
    if (id === 'baseado') rel.flags.baseadoNoite = noiteDe(now); else rel.flags.primeira = 1;
    addItem(ctx.state.inventory, item, 1);
    return { ...next(pick(npc, id === 'baseado' ? L.baseado : L.primeira)), hud: `Recebeu: ${item === 'baseado' ? 'baseado' : 'papelote'}.` };
  }
  if (id === 'partilha') {   // 11.7a V5: um pão por domingo, sem pergunta e sem troca
    const d = profile.domingo;
    if (!d || !domingo(now) || rel.flags.partilhaDia === dayOf(now)) return next('Por hoje foi o que deu.');
    if (room(ctx.state.inventory, d.item) < 1) return next('Tua mochila tá cheia.');
    rel.flags.partilhaDia = dayOf(now); addItem(ctx.state.inventory, d.item, 1);
    return { ...next(pick(npc, L.pegou)), hud: `Recebeu: ${ITEMS[d.item].name.toLowerCase()}.` };
  }
  if (id.startsWith('compra:')) {
    const r = buy(profile.id, ctx.state, rel.flags, +id.slice(7));
    return { ...next(r.ok ? (L.vendeu || 'Taí. Bom proveito.') : r.text), hud: r.ok ? r.text : '' };
  }
  if (id === 'voltar') return next('Mais alguma coisa?');
  if (id === 'grosso') {
    const before = moodOf(ctx);
    remember(rel, profile, 'ofendeu', now);
    return { end: true, line: pick(npc, L.ofendido[before]) };
  }
  return { end: true, line: pick(npc, L.tchau) };
}
