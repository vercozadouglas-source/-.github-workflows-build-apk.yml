import { dayOf, hourOf } from '../core/clock.js';
import { rand } from '../core/rng.js';
import { count, addItem, removeItem, room } from '../inventory/inventory.js';
import { trustOf, band, oncePerDay, remember } from '../npc/relationship.js';
import { RAIN, sortToday, rainAt } from '../weather/weather.js';

// Eventos do mundo, com condições claras (lugar, hora, abrigo, confiança) e no máximo uma vez por dia.
// Sem punição arbitrária: o que é ruim é avisado antes e tem como evitar.

export const GAROA = { from: 22, to: 5, chance: 0.35 };    // de madrugada; a 1ª noite sempre tem (a Dona Cida avisa)
export const MARMITA = { id: 'marmita-1', at: 12, until: 18, chance: 0.45 };
const HIDDEN = 1e9;                                          // "reaparece" num futuro que não chega
const NEAR = 6;                                              // m, para eventos com NPC

/** A noite que começa no dia `d` (22h de d até 5h de d+1) tem garoa? Sorteado uma vez e guardado. */
export function garoaOf(state, d) {
  if (d < 1) return false;
  const g = state.events.garoa;
  if (g[d] === undefined) g[d] = d === 1 ? true : rand(state) < GAROA.chance;
  return g[d];
}
/** Noite à qual um horário pertence (19h-5h), ou null de dia. */
export function nightOf(t) {
  const h = hourOf(t), d = dayOf(t);
  return h >= 19 ? d : h < 5 ? d - 1 : null;
}
export function isGaroa(state, t) {
  const h = hourOf(t), d = dayOf(t);
  if (h >= GAROA.from) return garoaOf(state, d);
  if (h < GAROA.to) return garoaOf(state, d - 1);
  return false;
}

const WAKE_REASON = {
  ruaComercial: 'O segurança de uma loja pediu para você sair da frente da porta.',
  praca: 'Um grupo saindo do bar passou fazendo barulho e você perdeu o sono.',
  default: 'Um carro de som passou devagar e você acordou num susto.',
};
export const WAKE_CHANCE = 0.35;

/** profiles: { id: perfil } dos NPCs; npcPos(id) -> { x, z, hidden } */
export function createEvents(state, { profiles, npcPos }) {
  const init = () => { if (state.world.pickups[MARMITA.id] === undefined) state.world.pickups[MARMITA.id] = HIDDEN; };
  init();
  let lastMin = -1;
  const done = (key) => { if (state.events.feitos[key]) return false; state.events.feitos[key] = true; return true; };
  const bandOf = (id) => band(trustOf(state.npcs[id].rel, profiles[id], state.time));
  const near = (id, pos) => { const n = npcPos(id); return !n.hidden && Math.hypot(n.x - pos.x, n.z - pos.z) <= NEAR; };

  return {
    /** Depois de carregar outro estado. */
    reset() { init(); lastMin = -1; },
    /** Chamado a cada quadro; trabalha uma vez por minuto de jogo. ctx = { sector, pos, covered }. Retorna mensagens. */
    update({ sector, pos, covered = false }) {
      const min = Math.floor(state.time);
      if (min === lastMin) return [];
      const step = lastMin < 0 ? 1 : Math.min(5, min - lastMin);   // minutos desde a última vez (limitado: dormir/viajar não conta)
      lastMin = min;
      const out = [], t = state.time, h = hourOf(t), d = dayOf(t);

      // Chuva de dia (11.2b): sorteada às 5h, sempre avisada antes; molha só ao relento.
      const w = sortToday(state, t), m = t % 1440;
      if (w?.tipo === 'chuva') {
        if (m >= w.ini - RAIN.warn && m < w.ini && done(`chuvaAviso:${d}`)) {
          out.push({ text: 'O céu está fechando para os lados do mar. Vai chover daqui a pouco: toldo, marquise ou o viaduto protegem.', level: 'aviso' });
        }
        const r = rainAt(state, t);
        if (r >= RAIN.wetAt && done(`chuvaIni:${d}`)) {
          state.events.feitos[`chuvaAviso:${d}`] = true;
          out.push({ text: 'Começou a chover. Debaixo de toldo, marquise ou do viaduto você fica seco.', level: 'aviso' });
        }
        if (m > w.fim + RAIN.ramp && state.events.feitos[`chuvaIni:${d}`] && done(`chuvaFim:${d}`)) out.push({ text: 'A chuva passou.' });
        // Cama de papelão na mochila: encharca depois de um tempo seguido na chuva, ao relento (uma vez por chuva)
        if (r >= RAIN.wetAt && !covered) {
          const wet = (state.events.chuvaMin || 0) + step;
          state.events.chuvaMin = wet;
          if (count(state.inventory, 'cama_papelao')) {
            if (done(`camaAviso:${d}`)) out.push({ text: 'A chuva está molhando a sua cama de papelão. Procure abrigo antes que ela encharque.', level: 'aviso' });
            if (wet >= RAIN.camaAfter && done(`camaMolhou:${d}`) && removeItem(state.inventory, 'cama_papelao', 1)) {
              out.push({ text: 'A sua cama de papelão encharcou e desmanchou. Não serve mais.', level: 'aviso' });
            }
          }
        } else state.events.chuvaMin = 0;
      } else if (state.events.chuvaMin) state.events.chuvaMin = 0;

      // Garoa: aviso no começo da noite, começo e fim.
      if (h >= 19 && h < GAROA.from && garoaOf(state, d) && done(`garoaAviso:${d}`)) {
        out.push({ text: 'O céu fechou. Vai garoar de madrugada: procure um lugar coberto para dormir.', level: 'aviso' });
      }
      const night = nightOf(t);
      if (isGaroa(state, t) && done(`garoaIni:${night}`)) out.push({ text: 'Começou a garoar. Ao relento, a noite vai ser fria e molhada.', level: 'aviso' });
      if (h >= GAROA.to && h < GAROA.to + 2 && state.events.feitos[`garoaIni:${d - 1}`] && done(`garoaFim:${d - 1}`)) out.push({ text: 'A garoa parou.' });

      // Marmita deixada num banco da praça (alguns dias, ao meio-dia).
      const mk = state.events.marmita;
      if (h >= MARMITA.at && h < MARMITA.until && done(`marmita:${d}`) && rand(state) < MARMITA.chance) {
        delete state.world.pickups[MARMITA.id];
        mk.dia = d;
        if (sector === 'praca') out.push({ text: 'Uma moça deixou uma marmita num banco da praça e seguiu, apressada.' });
      }
      if (mk.dia && (h >= MARMITA.until || d > mk.dia) && !(state.world.pickups[MARMITA.id] > t)) {
        state.world.pickups[MARMITA.id] = HIDDEN;   // ninguém pegou: alguém levou
        mk.dia = 0;
      }

      // Dona Cida, amiga, fechando a barraca: pão que sobrou.
      if (h >= 11.5 && h < 12 && bandOf('cida') === 'amigo' && near('cida', pos) && room(state.inventory, 'pao') > 0
          && oncePerDay(state.npcs.cida.rel, 'sobra', t)) {
        addItem(state.inventory, 'pao', 1);
        out.push({ text: 'A Dona Cida, fechando a barraca: "Sobrou esse pão. Leva, senão vai pro lixo."' });
      }
      // Bia, amiga, contando as moedas: divide o que comprou.
      if (h >= 19 && h < 21 && bandOf('bia') === 'amigo' && near('bia', pos) && room(state.inventory, 'pao') > 0
          && oncePerDay(state.npcs.bia.rel, 'divide', t)) {
        addItem(state.inventory, 'pao', 1);
        out.push({ text: 'A Bia conta as moedas e sorri: "Hoje rendeu! Comprei dois pães. Um é teu."' });
      }

      // Santa Teresa (etapa 10.3). Só acontecem perto da pessoa (NPC de outra região conta como longe).
      // Neide, amiga, fim de feira: frutas que não vende mais.
      if (h >= 12.5 && h < 13.5 && bandOf('neide') === 'amigo' && near('neide', pos) && room(state.inventory, 'manga') > 0
          && oncePerDay(state.npcs.neide.rel, 'sobra', t)) {
        addItem(state.inventory, 'manga', 1);
        out.push({ text: 'A Neide separa as frutas machucadas: "Essas eu não vendo mais. Pega uma, que fruta não espera."' });
      }
      // Seu Tião, amigo, de manhã na varanda: café passado na hora.
      if (h >= 6 && h < 8.5 && bandOf('tiao') === 'amigo' && near('tiao', pos) && room(state.inventory, 'cafe') > 0
          && oncePerDay(state.npcs.tiao.rel, 'cafe', t)) {
        addItem(state.inventory, 'cafe', 1);
        out.push({ text: 'O Seu Tião aparece com a garrafa térmica: "Passei agora. Toma um copo, que ajuda a subir ladeira."' });
      }
      // Pochete entregue pelo Seu Tião: na próxima vez que te vê, a Neide agradece.
      const po = state.missions.pochete;
      if (po?.path === 'tiao' && po.neideSabe === false && near('neide', pos)) {
        po.neideSabe = true;
        remember(state.npcs.neide.rel, profiles.neide, 'ajudou', t);
        out.push({ text: 'A Neide te chama de longe: "Foi você que achou minha pochete? O Seu Tião me contou. Deus te pague, viu?"' });
      }
      return out;
    },

    /**
     * Antes de dormir. Ao relento, à noite: a garoa molha (estraga a cama de papelão, acorda cedo);
     * sem garoa, às vezes alguém ou algo te acorda. De dia, na chuva (11.2b), ao relento e fora de cobertura: igual à garoa.
     * Retorna { place?, maxHours, notes, garoa, chuva }.
     */
    beforeSleep({ sheltered, sector, startedAt = state.time, covered = false }) {
      const night = nightOf(startedAt);
      const garoa = night != null && garoaOf(state, night);
      const rainSoon = [0, 30, 60, 90, 120].some((k) => rainAt(state, startedAt + k) > 0);   // chove agora ou logo depois de deitar
      const chuva = night == null && rainSoon && !sheltered && !covered;
      const out = { maxHours: 10, notes: [], garoa, chuva };
      if (chuva) {
        if (count(state.inventory, 'cama_papelao') && removeItem(state.inventory, 'cama_papelao', 1)) {
          out.notes.push('A chuva encharcou a sua cama de papelão. Ela não serve mais.');
        }
        out.place = 'chao';
        out.maxHours = count(state.inventory, 'agasalho') ? 6 : 4;
        out.notes.push('Você acordou molhado, com frio, e a roupa demora a secar.');
        return out;
      }
      if (sheltered || night == null) return out;
      if (garoa) {
        if (count(state.inventory, 'cama_papelao') && removeItem(state.inventory, 'cama_papelao', 1)) {
          out.notes.push('A garoa encharcou a sua cama de papelão. Ela não serve mais.');
        }
        out.place = 'chao';
        out.maxHours = count(state.inventory, 'agasalho') ? 6 : 4;
        out.notes.push('Você acordou molhado e com frio, antes do dia clarear.');
        return out;
      }
      if (rand(state) < WAKE_CHANCE) {
        out.maxHours = 2.5 + rand(state) * 1.5;
        out.notes.push(WAKE_REASON[sector] || WAKE_REASON.default);
      }
      return out;
    },
  };
}
