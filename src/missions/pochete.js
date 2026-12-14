import { count, addItem, removeItem, room } from '../inventory/inventory.js';
import { remember, trustOf, band } from '../npc/relationship.js';
import neide from '../npc/data/neide.js';
import tiao from '../npc/data/tiao.js';
import { registraFato } from '../npc/fama.js';

// Missão de Santa Teresa (etapa 10.3): "A pochete da feira".
// Começa ao achar, na ladeira, uma pochete com o RG da Neide (feirante). Duas formas de resolver, as duas valem:
//  A) devolver em mãos à Neide, na feirinha (de manhã): ela retribui com comida e passa a contar com você na feira;
//  B) deixar com o Seu Tião, que conhece todo mundo (qualquer hora em que ele esteja no largo/mirante):
//     ele entrega à Neide e, confiando em você, libera a varanda dele para dormir.
// A varanda também pode ser liberada depois, se o Seu Tião virar amigo.

export const VARANDA = 'varanda-tiao';
const PROFILES = { neide, tiao };
const bandOf = (state, id) => band(trustOf(state.npcs[id].rel, PROFILES[id], state.time));

function m(state) {
  return (state.missions.pochete ||= { step: 'nao', path: null, log: [] });
}
function log(st, text) { if (st.log[st.log.length - 1] !== text) st.log.push(text); }
/** A missão começa quando a pochete entra na mochila. */
function sync(state) {
  const st = m(state);
  if (st.step === 'nao' && count(state.inventory, 'pochete') > 0) {
    st.step = 'achou';
    log(st, 'Na ladeira, você achou uma pochete. Dentro: o RG de Neide Conceição, uma foto de um menino e um bilhete de ônibus.');
  }
  return st;
}

export default {
  id: 'pochete',
  title: 'A pochete da feira',
  region: 'santaTeresa',

  init(state) { m(state); },

  done: (state) => m(state).step === 'feita',
  started: (state) => sync(state).step !== 'nao',

  objective(state) {
    const st = sync(state);
    if (st.step !== 'achou') return null;
    return count(state.inventory, 'pochete')
      ? 'Devolver a pochete da Neide: ela vende na feirinha de manhã. O Seu Tião, do casarão do mirante, também a conhece.'
      : 'A pochete da Neide sumiu da mochila.';
  },

  options(ctx) {
    const { state, profile } = ctx, st = sync(state);
    const o = [];
    const tem = count(state.inventory, 'pochete') > 0;
    if (st.step === 'achou' && tem) {
      if (profile.id === 'neide') o.push({ id: 'm:pochete:neide', label: 'Devolver a pochete' });
      if (profile.id === 'tiao') o.push({ id: 'm:pochete:tiao', label: 'Deixar a pochete da Neide com o senhor' });
    }
    if (profile.id === 'tiao' && !state.world.permissoes[VARANDA]) o.push({ id: 'm:pochete:varanda', label: 'Perguntar se dá para dormir na varanda' });
    return o;
  },

  choose(ctx, id) {
    if (!id.startsWith('m:pochete:')) return null;
    const { state, profile, npc, now } = ctx, st = sync(state);
    const what = id.slice(10);

    if (what === 'neide') {
      if (!removeItem(state.inventory, 'pochete', 1)) return { line: 'Que pochete?' };
      remember(npc.rel, profile, 'ajudou', now);
      remember(npc.rel, profile, 'deu_item', now, 20);
      state.world.permissoes.feira = true;               // a Neide passa a contar com você (atividades da feira, 10.4)
      registraFato(state, { fato: 'devolveu-pochete', vitima: 'neide', nome: 'Neide', viu: ['neide'] });   // 11.7 R1: a feira fica sabendo
      st.step = 'feita'; st.path = 'neide';
      const comida = room(state.inventory, 'marmita') > 0 && addItem(state.inventory, 'marmita', 1) > 0;
      log(st, 'Você devolveu a pochete à Neide, na feira.' + (comida ? ' Ela fez questão de te dar a marmita dela.' : ''));
      return {
        line: 'Minha pochete! Meu RG, a foto do meu filho… Eu já tinha chorado a manhã inteira, achando que tinha perdido tudo na subida. '
          + (comida ? 'Toma, leva a minha marmita, que hoje eu almoço fruta. E escuta: precisando, aparece na feira. Sempre tem o que fazer aqui.' : 'Eu queria te dar alguma coisa, mas tua mochila tá cheia! Aparece na feira, que sempre tem o que fazer aqui.'),
        hud: 'Devolveu a pochete à Neide.' + (comida ? ' Recebeu: marmita.' : ''),
      };
    }

    if (what === 'tiao') {
      if (!removeItem(state.inventory, 'pochete', 1)) return { line: 'Que pochete?' };
      remember(npc.rel, profile, 'ajudou', now);
      remember(npc.rel, profile, 'deu_item', now, 15);
      state.world.permissoes[VARANDA] = true;
      registraFato(state, { fato: 'devolveu-pochete', vitima: 'neide', nome: 'Neide', viu: ['tiao'] });   // 11.7 R1: o Tião conta aos conhecidos
      st.step = 'feita'; st.path = 'tiao'; st.neideSabe = false;
      log(st, 'Você deixou a pochete com o Seu Tião. Ele vai entregar à Neide e liberou a varanda dele para você dormir.');
      return {
        line: 'Da Neide? Eu entrego hoje mesmo, ela passa aqui toda tarde. Olha… muita gente teria ficado com isso. '
          + 'Escuta: a varanda lá de casa é coberta. Se precisar de um canto pra dormir, pode encostar lá. Só não mexe nas plantas da minha falecida.',
        hud: 'Deixou a pochete com o Seu Tião. Você pode dormir na varanda dele.',
      };
    }

    if (what === 'varanda') {
      const b = band(trustOf(npc.rel, profile, now));
      if (b === 'amigo') {
        state.world.permissoes[VARANDA] = true;
        log(st, 'O Seu Tião liberou a varanda do casarão para você dormir.');
        return { line: 'Pra você? Pode. A varanda é coberta e ninguém incomoda. Só não pisa nas samambaias.', hud: 'Você pode dormir na varanda do Seu Tião.' };
      }
      if (b === 'desconfiado') return { line: 'Na minha casa? Depois do jeito que você me tratou? Não.' };
      return { line: 'A varanda é da minha casa, meu filho. Eu nem te conheço direito. Vamos conversando, que confiança se faz com o tempo.' };
    }
    return null;
  },

  canSleep(state, poiId) {
    if (poiId !== VARANDA) return { ok: true };
    if (!state.world.permissoes[VARANDA]) return { ok: false, text: 'É a varanda da casa do Seu Tião, cheia de vasos de planta. Melhor falar com ele antes.' };
    if (bandOf(state, 'tiao') === 'desconfiado') {
      delete state.world.permissoes[VARANDA];
      return { ok: false, text: 'Depois do que aconteceu, o Seu Tião não quer mais você na varanda dele.' };
    }
    return { ok: true };
  },

  /** Primeira noite na varanda: o Seu Tião vira vizinho. */
  afterSleep(state, { poiId }) {
    const st = m(state);
    if (poiId !== VARANDA || st.dormiuVaranda) return null;
    st.dormiuVaranda = true;
    remember(state.npcs.tiao.rel, tiao, 'vizinho', state.time);
    const cafe = room(state.inventory, 'cafe') > 0 && addItem(state.inventory, 'cafe', 1) > 0;
    log(st, 'Você passou a noite na varanda do Seu Tião.');
    return { title: 'A varanda do Seu Tião', text: 'Você acorda com o barulho do regador. O Seu Tião rega as samambaias devagar, uma por uma, conversando baixinho com elas. '
      + '"Era ela que fazia isso", ele diz, sem olhar para você. "Agora sou eu."'
      + (cafe ? ' Depois some lá dentro e volta com dois copos de café. Um é seu.' : ' Depois some lá dentro, assobiando.') };
  },

  journal(state) {
    const st = sync(state);
    if (st.step === 'nao') return null;
    return { title: this.title, done: st.step === 'feita', objective: this.objective(state), log: st.log.slice() };
  },
};
