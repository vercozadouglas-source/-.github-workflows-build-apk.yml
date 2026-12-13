import { count, addItem, removeItem, room } from '../inventory/inventory.js';
import { hourOf } from '../core/clock.js';
import { remember, trustOf, band } from '../npc/relationship.js';
import jorge from '../npc/data/jorge.js';
import bia from '../npc/data/bia.js';

// Missão inicial: "Um lugar para a noite". Duas formas de resolver:
//  A) ganhar a confiança do Jorge (2 garrafas PET) e dormir no barraco de zinco;
//  B) fazer a própria cama de papelão e combinar com a Bia um canto na marquise.
// Termina ao dormir, à noite, num dos lugares liberados. Os dois caminhos valem.

const BARRACO = 'abrigo-zinco', MARQUISE = 'marquise-2';
const PROFILES = { jorge, bia };
const GARRAFAS = 2;

const bandOf = (state, id) => band(trustOf(state.npcs[id].rel, PROFILES[id], state.time));
const isNight = (t) => { const h = hourOf(t); return h >= 19 || h < 5; };

function m(state) {
  return (state.missions.noite ||= { step: 'cida', jorge: null, bia: null, path: null, log: [] });
}
function log(st, text) { if (st.log[st.log.length - 1] !== text) st.log.push(text); }
function grant(state, st, place, path) {
  state.world.permissoes[place] = true;
  st[path] = 'ok';
  st.step = 'dormir';
}

export default {
  id: 'noite',
  title: 'Um lugar para a noite',

  init(state) { m(state); },

  done: (state) => m(state).step === 'feita',

  /** Texto curto do objetivo atual (ou null quando acabou). */
  objective(state) {
    const st = m(state);
    if (st.step === 'feita') return null;
    if (st.step === 'cida') return 'Falar com a Dona Cida, na barraca da praça, sobre onde passar a noite.';
    if (st.step === 'dormir') {
      const where = [];
      if (state.world.permissoes[BARRACO]) where.push('no barraco do Jorge (viaduto)');
      if (state.world.permissoes[MARQUISE]) where.push('na marquise, ao lado da Bia');
      return `Dormir ${where.join(' ou ')}, à noite (depois das 19h).`;
    }
    const parts = ['Arrumar um lugar coberto para a noite.'];
    if (st.jorge === 'garrafas') parts.push(`O Jorge quer ${GARRAFAS} garrafas PET vazias.`);
    if (st.bia === 'cama') parts.push('A Bia pede que você leve uma cama de papelão.');
    if (!st.jorge && !st.bia) parts.push('Peça ao Jorge (viaduto) ou combine com a Bia (marquise).');
    return parts.join(' ');
  },

  /** Opções extras na conversa. */
  options(ctx) {
    const { state, profile } = ctx, st = m(state);
    if (st.step === 'feita') return [];
    const o = [];
    if (profile.id === 'cida' && st.step === 'cida') o.push({ id: 'm:noite:cida', label: 'Perguntar onde passar a noite' });
    if (profile.id === 'jorge' && !state.world.permissoes[BARRACO]) {
      if (st.jorge === 'garrafas') {
        const n = count(state.inventory, 'garrafa_vazia');
        o.push({ id: 'm:noite:garrafas', label: n >= GARRAFAS ? `Entregar ${GARRAFAS} garrafas PET vazias` : `Entregar garrafas (tem ${n} de ${GARRAFAS})`, disabled: n < GARRAFAS });
      } else o.push({ id: 'm:noite:jorge', label: 'Pedir para dormir no barraco' });
    }
    if (profile.id === 'bia' && !state.world.permissoes[MARQUISE]) o.push({ id: 'm:noite:bia', label: 'Perguntar se dá para dormir na marquise' });
    return o;
  },

  choose(ctx, id) {
    if (!id.startsWith('m:noite:')) return null;
    const { state, profile, npc, now } = ctx, st = m(state);
    const b = band(trustOf(npc.rel, profile, now));
    const what = id.slice(8);

    if (what === 'cida') {
      if (st.step === 'cida') st.step = 'buscar';
      log(st, 'A Dona Cida avisou: vai garoar à noite. Coberto, só o barraco do Jorge ou a marquise da Bia.');
      return { line: 'Hoje vai garoar de madrugada, o rádio falou. Coberto por aqui só tem dois cantos: o barraco de zinco do Jorge, lá no viaduto, e a marquise depois do beco, onde a Bia dorme. O Jorge é desconfiado, chega com jeito. A Bia é um doce, mas não gosta que durmam no papelão dela.' };
    }

    if (what === 'jorge') {
      if (st.step === 'cida') st.step = 'buscar';
      if (b === 'desconfiado') {
        log(st, 'O Jorge ainda não confia em você para deixar dormir no barraco.');
        return { line: 'Nem te conheço e já quer entrar onde eu guardo minhas coisas? Primeiro mostra que é gente direita.', hud: 'O Jorge ainda não confia em você.' };
      }
      if (b === 'amigo') {
        grant(state, st, BARRACO, 'jorge');
        log(st, 'O Jorge liberou um canto do barraco de zinco.');
        return { line: 'Pra você, tem canto. O da esquerda. Não mexe nos meus sacos e a gente se entende.', hud: 'Você pode dormir no barraco do Jorge.' };
      }
      st.jorge = 'garrafas';
      log(st, `O Jorge topa dividir o barraco se você levar ${GARRAFAS} garrafas PET vazias.`);
      return { line: `O barraco é onde eu guardo o material que eu vendo. Faz assim: me traz ${GARRAFAS} garrafas PET vazias, que eu levo no ferro-velho amanhã. Aí tem um canto pra você.` };
    }

    if (what === 'garrafas') {
      if (!removeItem(state.inventory, 'garrafa_vazia', GARRAFAS)) return { line: 'Cadê as garrafas?' };
      remember(npc.rel, profile, 'negociou', now);
      grant(state, st, BARRACO, 'jorge');
      log(st, 'Você levou as garrafas. O Jorge liberou um canto do barraco.');
      return { line: 'Tá certo. Palavra é palavra. O canto da esquerda é teu. Não mexe nos meus sacos e a gente se entende.', hud: `Entregou ${GARRAFAS} garrafas PET. Você pode dormir no barraco do Jorge.` };
    }

    if (what === 'bia') {
      if (st.step === 'cida') st.step = 'buscar';
      if (b === 'desconfiado') {
        log(st, 'A Bia não quer dividir a marquise depois de como foi tratada.');
        return { line: 'Depois de como você me tratou? Acho melhor não.' };
      }
      if (count(state.inventory, 'cama_papelao') < 1) {
        st.bia = 'cama';
        log(st, 'A Bia divide a marquise se você levar a sua própria cama de papelão (2 papelões).');
        return { line: 'Tem espaço, sim! Mas o chão aqui é gelado e eu não tenho papelão sobrando. Faz uma cama de papelão, dois papelões resolvem, e vem.' };
      }
      grant(state, st, MARQUISE, 'bia');
      log(st, 'A Bia abriu espaço na marquise para a sua cama de papelão.');
      return { line: 'Ah, já tem cama! Então vem. Tem espaço do lado. Só não ronca muito… mentira, ronca à vontade.', hud: 'Você pode dormir na marquise.' };
    }
    return null;
  },

  /** Pode dormir neste ponto? Só os lugares que são de alguém precisam de licença. */
  canSleep(state, poiId) {
    if (poiId === BARRACO) {
      if (!state.world.permissoes[BARRACO]) return { ok: false, text: 'Tem coisas do Jorge guardadas aqui: o carrinho, sacos de latinha. Melhor falar com ele antes de dormir aí.' };
      if (bandOf(state, 'jorge') === 'desconfiado') {
        delete state.world.permissoes[BARRACO];
        return { ok: false, text: 'Depois do que aconteceu, o Jorge não quer mais você no barraco dele.' };
      }
    }
    if (poiId === MARQUISE) {
      if (!state.world.permissoes[MARQUISE]) return { ok: false, text: 'Esse canto da marquise é onde a Bia dorme e guarda as coisas dela. Combine com ela antes.' };
      if (bandOf(state, 'bia') === 'desconfiado') {
        delete state.world.permissoes[MARQUISE];
        return { ok: false, text: 'Depois do que aconteceu, a Bia prefere que você durma em outro lugar.' };
      }
      if (count(state.inventory, 'cama_papelao') < 1) return { ok: false, text: 'Sem a sua cama de papelão, você ia acabar dormindo no papelão da Bia. Combinado é combinado.' };
    }
    return { ok: true };
  },

  /** Depois de dormir: completa a missão se dormiu à noite num lugar liberado. Retorna um epílogo ou null. */
  afterSleep(state, { poiId, startedAt, garoa }) {
    const st = m(state);
    // Só os dois lugares desta missão (outras regiões têm abrigos com licença própria).
    if (st.step === 'feita' || (poiId !== BARRACO && poiId !== MARQUISE) || !state.world.permissoes[poiId] || !isNight(startedAt)) return null;
    st.step = 'feita';
    if (poiId === BARRACO) {
      st.path = 'jorge';
      remember(state.npcs.jorge.rel, jorge, 'vizinho', state.time);
      const cafe = room(state.inventory, 'cafe') > 0 && addItem(state.inventory, 'cafe', 1) > 0;
      log(st, 'Você passou a noite no barraco do Jorge.');
      return { title: 'Um lugar para a noite', text: (garoa ? 'A garoa bateu no zinco a madrugada toda, mas lá dentro ficou seco.' : 'A noite esfriou, mas dentro do barraco o vento não entrava.') + ' Quando você acorda, o Jorge já está de pé, amarrando os sacos de latinha.'
        + (cafe ? ' Do lado da sua cabeça tem um copo de café. Quando você agradece, ele só levanta o chapéu.' : ' Quando você agradece, ele só levanta o chapéu.')
        + ' Você ganhou um vizinho.' };
    }
    st.path = 'bia';
    remember(state.npcs.bia.rel, bia, 'vizinho', state.time);
    const manga = room(state.inventory, 'manga') > 0 && addItem(state.inventory, 'manga', 1) > 0;
    log(st, 'Você passou a noite na marquise, ao lado da Bia.');
    return { title: 'Um lugar para a noite', text: 'Você acorda com a Bia treinando malabares em silêncio, para não te acordar. "Dormiu bem? Eu falo dormindo, desculpa."'
      + (manga ? ' Ela joga uma manga para você: "Café da manhã de campeão."' : '')
      + ' Pela primeira vez em dias, você não acordou sozinho.' };
  },

  journal(state) {
    const st = m(state);
    return { title: this.title, done: st.step === 'feita', objective: this.objective(state), log: st.log.slice() };
  },
};
