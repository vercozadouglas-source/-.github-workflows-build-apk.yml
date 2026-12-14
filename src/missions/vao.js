import { count, removeItem } from '../inventory/inventory.js';
import { hourOf } from '../core/clock.js';
import { alterado } from '../needs/substances.js';
import { remember, trustOf, band } from '../npc/relationship.js';
import kelly from '../npc/data/kelly.js';

// 11.7a V3: o vão da Kelly (docs/PLANO_11.7a.md, D2 e D4). Não é uma missão com objetivo: é um abrigo que se ganha com confiança.
//  - Só a Kelly decide, de dia (12h a 21h, acordada e fora do trabalho), por UMA noite: a licença vale para a noite em que foi pedida.
//  - Confiança neutra: um cigarro pelo teto. Amiga: de graça. Desconfiada: não.
//  - Pode dormir ali das 21h às 4h, quando ela está fora. Ronda no ponto dela na mesma noite (`rel.flags.rondou`) = hoje não.
//  - Quem acorda: ninguém (abrigo coberto). O que acontece entre os dois fica fora da tela; o texto mostra só o frio, o café e a conversa.
//  - V4: chegar alterado (cocaína nas últimas 6 h) derruba a licença e nega o pedido: "assim não, hoje não".

export const VAO = 'vao-kelly';
const CIGARRO = 1;

/** A "noite k" vai das 12h do dia k às 12h do dia seguinte (a mesma conta da ronda em src/npc/dialogue.js). */
export const noiteDe = (t) => Math.floor((t - 720) / 1440);

const bandOf = (state) => band(trustOf(state.npcs.kelly.rel, kelly, state.time));
function m(state) { return (state.missions.vao ||= { pedido: null, noites: 0, log: [] }); }
function log(st, text) { if (st.log[st.log.length - 1] !== text) st.log.push(text); }
const licenca = (state) => state.world.permissoes[VAO]?.noite === noiteDe(state.time);
function conceder(state, st, hud, line) {
  state.world.permissoes[VAO] = { noite: noiteDe(state.time) };
  log(st, 'A Kelly deixou você passar a noite no vão, atrás da caçamba.');
  return { line, hud };
}

export default {
  id: 'vao',
  title: 'O vão da Kelly',
  region: 'lapa',

  init(state) { m(state); },
  done: () => false,
  objective: () => null,

  options(ctx) {
    const { state, profile, now } = ctx;
    if (profile.id !== 'kelly') return [];
    const st = m(state), h = hourOf(now);
    if (h < 12 || h >= 21 || licenca(state)) return [];
    const o = [{ id: 'm:vao:pedir', label: 'Perguntar se dá para passar a noite no vão' }];
    if (st.pedido === noiteDe(now) && bandOf(state) === 'neutro') {
      const n = count(state.inventory, 'cigarro');
      o.push({ id: 'm:vao:cigarro', label: n >= CIGARRO ? 'Dar um cigarro pelo lugar' : 'Dar um cigarro pelo lugar (você não tem)', disabled: n < CIGARRO });
    }
    return o;
  },

  choose(ctx, id) {
    if (!id.startsWith('m:vao:')) return null;
    const { state, npc, now } = ctx, st = m(state), b = bandOf(state), what = id.slice(6);
    if (what === 'pedir') {
      if (alterado(state)) return { line: 'Você tá alterado, dá pra ver. Assim eu não deixo, nem de dia: o vão é o meu sossego. Volta quando passar.', hud: 'A Kelly não deixa ninguém alterado no vão.' };
      if (npc.rel.flags.rondou === noiteDe(now) - 1) return { line: 'Ontem à noite você ficou rondando o meu ponto. Eu avisei. Hoje não, meu bem. Amanhã a gente vê.' };
      if (b === 'desconfiado') { log(st, 'A Kelly ainda não confia em você para dividir o vão.'); return { line: 'O vão é o único lugar onde eu durmo sossegada. Não vou botar quem eu não conheço lá dentro. Sem ofensa.', hud: 'A Kelly ainda não confia em você.' }; }
      if (b === 'amigo') return conceder(state, st, 'Você pode passar a noite no vão da Kelly.', 'Pra você? Pode. É atrás da caçamba, no fim do viaduto: entra de lado, pela fresta. Eu saio às nove, só volto de madrugada. Deixa tudo como tá, e se esfriar, tem o cobertor dobrado.');
      st.pedido = noiteDe(now);
      return { line: 'O vão eu achei sozinha, e custou. Quem quer um teto de mim paga o aluguel: um cigarro, que dividir lugar é isso. Combinado? Eu saio às nove; você entra depois e sai antes de eu voltar.' };
    }
    if (what === 'cigarro') {
      if (!removeItem(state.inventory, 'cigarro', CIGARRO)) return { line: 'Cadê o cigarro?' };
      remember(npc.rel, kelly, 'deu_item', now, 6);
      return conceder(state, st, 'Deu um cigarro. Você pode passar a noite no vão da Kelly.', 'Combinado, então. Atrás da caçamba, no fim do viaduto; entra de lado pela fresta. Eu saio às nove. Deixa tudo como tá, e não conta pra ninguém, tá?');
    }
    return null;
  },

  canSleep(state, poiId) {
    if (poiId !== VAO) return { ok: true };
    const h = hourOf(state.time), rel = state.npcs.kelly.rel;
    if (!licenca(state)) {
      if (h >= 4 && h < 12) return { ok: false, text: 'De manhã o vão é da Kelly: ela dorme ali. Entrar sem combinar seria invadir o único canto sossegado dela.' };
      return { ok: false, text: 'Esse cantinho arrumado é da Kelly. Melhor pedir a ela, de dia, antes de dormir aí.' };
    }
    if (h >= 4 && h < 21) return { ok: false, text: h < 12 ? 'A Kelly já deve estar voltando. O vão é dela de manhã.' : 'A Kelly só deixa dormir a partir das nove da noite, depois que ela sai.' };
    if (alterado(state)) { delete state.world.permissoes[VAO]; return { ok: false, text: 'Você sabe que a Kelly não deixa ninguém alterado no vão dela. Hoje não.' }; }
    if (rel.flags.rondou === noiteDe(state.time)) { delete state.world.permissoes[VAO]; return { ok: false, text: 'A Kelly te viu rondando o ponto dela hoje. Ela tinha avisado: hoje não.' }; }
    if (bandOf(state) === 'desconfiado') { delete state.world.permissoes[VAO]; return { ok: false, text: 'Depois do que aconteceu, a Kelly não quer mais você no vão dela.' }; }
    return { ok: true };
  },

  /** Depois da noite: ela volta quase de manhã, ajeita-se do outro lado do colchão e divide o café da térmica. Nada além disso aparece. */
  afterSleep(state, { poiId, startedAt }) {
    if (poiId !== VAO || !licenca(state)) return null;
    const st = m(state), primeira = st.noites === 0;
    st.noites++;
    delete state.world.permissoes[VAO];
    remember(state.npcs.kelly.rel, kelly, 'vizinho', state.time);
    const n = state.needs;
    n.energia = Math.min(100, n.energia + 12); n.sede = Math.min(100, n.sede + 4);   // o café quente (como o da Dona Cida)
    log(st, primeira ? 'Você passou a primeira noite no vão da Kelly.' : 'Você passou mais uma noite no vão da Kelly.');
    return { title: 'O vão da Kelly', text: (primeira
      ? 'O vão é pequeno, mas o vento não entra. Quase de manhã você ouve passos leves na fresta, o sapato sendo tirado, a respiração de alguém muito cansado. Ela não diz nada; se ajeita do outro lado do colchão, por causa do frio. Vocês conversam baixo até o sono vir de novo. '
      : 'Quase de manhã você ouve a Kelly entrar, tirar o sapato e se ajeitar do outro lado do colchão. Vocês conversam baixo, sobre nada, até o sono vir. ')
      + 'Quando o dia clareia pela fresta, ela serve o café quente da garrafa térmica na tampa. "Bebe. Hoje a gente se vê de novo, né?" (energia +12, sede +4)' };
  },

  journal(state) {
    const st = m(state);
    if (!st.log.length) return null;
    return { title: this.title, done: false, objective: null, log: st.log.slice() };
  },
};
