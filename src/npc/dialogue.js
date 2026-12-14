import { ITEMS, lower } from '../inventory/items.js';
import { count, addItem, removeItem, room } from '../inventory/inventory.js';
import { hourOf } from '../core/clock.js';
import { remember, trustOf, band, recentMemory, oncePerDay, doneToday } from './relationship.js';
import { offersFor, canTrade, doTrade, describe } from '../economy/trade.js';
import { SHOPS } from '../economy/config.js';
import { shopOffers, buy, fmtMoney, moneyOf } from '../economy/money.js';
import { cheiraMaconha, dependencia } from '../needs/substances.js';
import { ajusteFama, comentario } from './fama.js';

// Conversa por templates condicionais (sem geração online).
// ctx = { npc (estado do NPC: rel, slot), profile, state (jogador), now, hooks? }
// hooks (missões): { options(ctx) -> [opção], choose(ctx, id) -> { line, hud? } | null }
// view = { line, note, options: [{ id, label, disabled? }], mood, end? }

const AWAKE_MIN = 30;   // minutos acordado depois de ser acordado

function pick(npc, arr) {
  if (!arr?.length) return '';
  npc.rel.flags.n = ((npc.rel.flags.n || 0) + 1) % 997;
  return arr[npc.rel.flags.n % arr.length];
}

const isSleeping = (npc, now) => npc.slot?.pose === 'deitado' && !(npc.rel.flags.awakeUntil > now);
const wantsWater = (profile, npc, now) => profile.needsWaterAfter != null && hourOf(now) >= profile.needsWaterAfter && !doneToday(npc.rel, 'agua', now);

// 11.7 R1: o que a rua conta ajusta só a faixa de humor (sem gravar confiança).
function mood(ctx) { return band(trustOf(ctx.npc.rel, ctx.profile, ctx.now) + ajusteFama(ctx.state, ctx.profile.id, ctx.now)); }

function playerRemark(ctx) {
  const n = ctx.state.needs, L = ctx.profile.lines.notaEstado || {};
  if (n.sede < 25) return L.sede;
  if (n.fome < 25) return L.fome;
  if (n.energia < 20) return L.energia;
  return '';
}

function baseOptions(ctx) {
  const { npc, profile, state, now } = ctx;
  const b = mood(ctx);
  const o = (ctx.hooks?.options(ctx) || []).map((m) => ({ ...m, mission: true }));
  if (wantsWater(profile, npc, now)) {
    o.push({ id: 'darAgua', label: count(state.inventory, 'garrafa_agua') ? 'Dar sua garrafa de água' : 'Dar água (você não tem)', disabled: !count(state.inventory, 'garrafa_agua') });
    o.push({ id: 'negarAgua', label: 'Não tenho como ajudar agora' });
  }
  if (profile.lines.ofereceAgua && state.needs.sede < 25 && b !== 'desconfiado' && !doneToday(npc.rel, 'ofereceu', now)) {
    o.push({ id: 'aceitarAgua', label: 'Aceitar a água' });
  }
  if (!doneToday(npc.rel, 'cump', now)) o.push({ id: 'cumprimentar', label: 'Cumprimentar' });
  o.push({ id: 'perguntar', label: 'Perguntar sobre o lugar' });
  if (!doneToday(npc.rel, 'pedir', now)) o.push({ id: 'pedir', label: 'Pedir ajuda' });
  if (state.inventory.items.length) o.push({ id: 'oferecer', label: 'Oferecer algo' });
  if (profile.trades) o.push({ id: 'negociar', label: 'Negociar' });
  if (SHOPS[profile.id] && b !== 'desconfiado') o.push({ id: 'comprar', label: 'Comprar' });
  o.push({ id: 'grosso', label: 'Ser grosso' });
  o.push({ id: 'tchau', label: 'Tchau' });
  return o;
}

/** Abre a conversa. */
export function openConversation(ctx) {
  const { npc, profile, now } = ctx;
  const L = profile.lines;
  if (isSleeping(npc, now)) {
    return { line: '', note: pick(npc, L.dormindo) || `${profile.name} está dormindo.`, mood: mood(ctx),
      options: [{ id: 'deixar', label: 'Deixar dormir' }, { id: 'acordar', label: 'Acordar' }] };
  }
  // 11.7a: quem está trabalhando (agenda com busy) atende curto e pede para voltar de dia. Insistir na mesma noite é rondar o ponto.
  if (npc.slot?.busy && L.ocupada) {
    const noite = Math.floor((now - 720) / 1440);
    const jaFalou = npc.rel.flags.ocupNoite === noite;
    npc.rel.flags.ocupNoite = noite;
    if (jaFalou) npc.rel.flags.rondou = noite;
    return { line: jaFalou && L.ocupadaDeNovo ? pick(npc, L.ocupadaDeNovo) : pick(npc, L.ocupada[mood(ctx)]), note: '', mood: mood(ctx), options: [{ id: 'tchau', label: 'Tchau' }] };
  }
  let line;
  if (wantsWater(profile, npc, now)) line = pick(npc, L.pedeAgua);
  else {
    const mem = recentMemory(npc.rel, now);
    line = mem === 'ofensa' ? pick(npc, L.lembraOfensa) : mem === 'ajuda' ? pick(npc, L.lembraAjuda) : pick(npc, L.greet[mood(ctx)]);
    const r = playerRemark(ctx);
    if (r) line += ' ' + r;
    // 11.7a V4: reações sem sermão. Cheiro de maconha na barraca; amiga que oferece o CAPS AD a quem está dependente de cocaína.
    if (L.cheiro?.length && cheiraMaconha(ctx.state) && oncePerDay(npc.rel, 'cheiro', now)) line = pick(npc, L.cheiro) + ' ' + line;
    if (L.caps?.length && mood(ctx) === 'amigo' && dependencia(ctx.state, 'cocaina') > 40 && oncePerDay(npc.rel, 'caps', now)) line = pick(npc, L.caps);
    const fama = comentario(ctx.state, profile.id, npc.rel, now);   // 11.7 R1: o que a rua contou sobre você
    if (fama) line = fama + ' ' + line;
  }
  return { line, note: npc.slot?.act ? `${profile.name} está ${npc.slot.act}.` : '', mood: mood(ctx), options: baseOptions(ctx) };
}

/** Executa uma opção. Retorna a próxima view (ou end: true) e, às vezes, um texto para o HUD. */
export function choose(ctx, id) {
  const { npc, profile, state, now } = ctx;
  const L = profile.lines, rel = npc.rel;
  const next = (line, extra = {}) => ({ line, note: '', mood: mood(ctx), options: baseOptions(ctx), ...extra });
  const b = mood(ctx);

  const m = ctx.hooks?.choose(ctx, id);
  if (m) return next(m.line, { hud: m.hud || '' });
  if (id === 'deixar') return { end: true, line: '' };
  if (id === 'acordar') {
    remember(rel, profile, 'acordou', now);
    rel.flags.awakeUntil = now + AWAKE_MIN;
    return next(pick(npc, L.acordado) || 'Hã? O que foi?');
  }
  if (id === 'cumprimentar') {
    if (oncePerDay(rel, 'cump', now)) remember(rel, profile, 'cumprimentou', now);
    return next(pick(npc, L.respCumprimento[mood(ctx)]));
  }
  if (id === 'perguntar') {
    if (oncePerDay(rel, 'perg', now)) remember(rel, profile, 'perguntou', now);
    return next(pick(npc, L.dicas));
  }
  if (id === 'pedir') {
    if (!oncePerDay(rel, 'pedir', now)) return next(pick(npc, L.jaAjudou));
    const h = profile.help[b];
    let hud = '';
    if (h.item && room(state.inventory, h.item) > 0) {
      addItem(state.inventory, h.item, 1);
      remember(rel, profile, 'aceitou_ajuda', now);
      hud = `Recebeu: ${lower(h.item)}.`;
      if (profile.id === 'cida' && hourOf(now) < 10 && room(state.inventory, 'cafe') > 0) { addItem(state.inventory, 'cafe', 1); hud += ' E um copo de café.'; }
    }
    return next(h.text, { hud });
  }
  if (id === 'oferecer') {
    const ids = [...new Set(state.inventory.items.map((i) => i.id))];
    return { line: 'O que você quer oferecer?', note: '', mood: b,
      options: [...ids.map((i) => ({ id: 'dar:' + i, label: ITEMS[i].name })), { id: 'voltar', label: 'Voltar' }] };
  }
  if (id.startsWith('dar:')) {
    const item = id.slice(4);
    if (!removeItem(state.inventory, item, 1)) return next('…');
    const value = profile.wants?.[item] ?? 2;
    remember(rel, profile, 'deu_item', now, value);
    return next(pick(npc, L.obrigado), { hud: `Deu: ${lower(item)}.` });
  }
  if (id === 'darAgua') {
    if (!removeItem(state.inventory, 'garrafa_agua', 1)) return next('…');
    oncePerDay(rel, 'agua', now);
    remember(rel, profile, 'ajudou', now);
    addItem(state.inventory, 'garrafa_vazia', 1);   // ela devolve a garrafa
    return next(pick(npc, L.obrigadoAgua || L.obrigado), { hud: 'Deu água para ' + profile.name + '. Ela devolveu a garrafa vazia.' });
  }
  if (id === 'negarAgua') {
    oncePerDay(rel, 'agua', now);
    if (!count(state.inventory, 'garrafa_agua')) return next(pick(npc, L.semAgua)); // sem água: não pesa contra
    remember(rel, profile, 'recusou', now);
    return next(pick(npc, L.semAgua));
  }
  if (id === 'aceitarAgua') {
    oncePerDay(rel, 'ofereceu', now);
    state.needs.sede = Math.min(100, state.needs.sede + 30);
    remember(rel, profile, 'aceitou_ajuda', now);
    return next(pick(npc, L.ofereceAgua), { hud: `${profile.name} dividiu a água dela com você (sede +30).` });
  }
  if (id === 'negociar') {
    const offers = offersFor(profile, b);
    if (!offers.length) return next(pick(npc, L.semTroca));
    return { line: 'O que você tem pra trocar?', note: '', mood: b,
      options: [...offers.map((o, i) => {
        const c = canTrade(state, o, rel.flags);
        return { id: 'trocar:' + i, label: `Dar ${describe(o.give)} por ${describe(o.get)}${c.stock ? ' (acabou por hoje)' : ''}`, disabled: !c.ok };
      }), { id: 'voltar', label: 'Voltar' }] };
  }
  if (id.startsWith('trocar:')) {
    const offer = offersFor(profile, b)[+id.slice(7)];
    const r = offer ? doTrade(state, offer, rel.flags) : { ok: false, text: '' };
    if (r.ok) remember(rel, profile, 'negociou', now);
    return next(r.ok ? pick(npc, L.trocaFeita) : (L.semEstoque && canTrade(state, offer, rel.flags).stock ? L.semEstoque : r.text), { hud: r.ok ? r.text : '' });
  }
  // 11.5: comprar com dinheiro (pão e café da Cida, manga da Neide), com limite por dia.
  if (id === 'comprar') {
    const offers = shopOffers(profile.id, state, rel.flags);
    return { line: L.vende || 'O que vai ser?', note: `Você tem ${fmtMoney(moneyOf(state))}.`, mood: b,
      options: [...offers.map((o) => ({ id: 'compra:' + o.i, label: `${ITEMS[o.item].name}: ${fmtMoney(o.price)}${o.why ? ` (${o.why.toLowerCase()})` : ''}`, disabled: !!o.why })),
        { id: 'voltar', label: 'Voltar' }] };
  }
  if (id.startsWith('compra:')) {
    const r = buy(profile.id, state, rel.flags, +id.slice(7));
    return next(r.ok ? (L.vendeu || 'Taí. Bom proveito.') : r.text, { hud: r.ok ? r.text : '' });
  }
  if (id === 'grosso') {
    const before = b;
    remember(rel, profile, 'ofendeu', now);
    return { end: true, line: pick(npc, L.ofendido[before]) };
  }
  if (id === 'voltar') return next('Mais alguma coisa?');
  return { end: true, line: pick(npc, L.tchau) };
}
