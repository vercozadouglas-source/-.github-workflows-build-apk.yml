import { hourOf, dayOf } from '../core/clock.js';
import { passTime } from '../core/survival.js';
import { rand } from '../core/rng.js';
import { addItem, room } from '../inventory/inventory.js';
import { qty } from '../inventory/items.js';
import { remember, trustOf, band } from '../npc/relationship.js';
import { ALL_NPCS } from '../npc/index.js';
import { RAIN, rainAt } from '../weather/weather.js';

// Atividades (etapa 10.4): trabalhos curtos que fazem o tempo passar e rendem itens.
// Usam o que já existe: pontos de interesse (type 'atividade'), inventário, confiança dos NPCs e agendas.
// Sem dinheiro: a economia complexa está adiada; o pagamento é em comida ou material.
// Estado salvo: state.world.atividades[chave] = dia (uma vez por dia) ou minuto em que volta a render (lixeiras).

const PROFILE = Object.fromEntries(ALL_NPCS.map((p) => [p.id, p]));
const MIN_ENERGIA = 20;

const store = (state) => (state.world.atividades ||= {});
const npcAt = (state, id, spots, x, z, r = 4.5) => {
  const n = state.npcs?.[id];
  return !!n && spots.includes(n.spot) && Math.hypot(n.x - x, n.z - z) < r;
};
const bandOf = (state, id) => band(trustOf(state.npcs[id].rel, PROFILE[id], state.time));

/** Dá a recompensa (tudo ou nada); devolve o texto do que entrou. */
function give(state, items) {
  for (const [id, q] of Object.entries(items)) if (room(state.inventory, id) < q) return null;
  for (const [id, q] of Object.entries(items)) addItem(state.inventory, id, q);
  return Object.entries(items).map(([id, q]) => qty(id, q)).join(' e ');
}

// ---------- Banca da Neide (Santa Teresa) ----------
// Manhã (barraca aberta): ajudar a vender, 1 h, 2 mangas. Depois das 13h: ajudar a desmontar, 40 min, 2 papelões e 1 manga.
// Precisa da licença da feira (missão da pochete, caminho A) ou da Neide como amiga.
function feira(state, t) {
  const h = hourOf(state.time), day = dayOf(state.time), st = store(state);
  const desmontar = h >= 13;
  if (rainAt(state) >= RAIN.wetAt) return { text: 'Com essa chuva a Neide está recolhendo a lona e cobrindo as frutas. A feira volta quando a chuva passar.' };
  const here = npcAt(state, 'neide', desmontar ? ['barraca', 'feiraFundo'] : ['barraca'], t.x, t.z, 6);
  if (!here) return { text: h < 13 ? 'A Neide não está na barraca agora. Ela abre cedo, lá pelas seis e meia.' : 'A feira já foi desmontada. A Neide volta amanhã cedo.' };
  if (!state.world.permissoes.feira && bandOf(state, 'neide') !== 'amigo') {
    return { text: 'A Neide te olha de cima a baixo: "Ajuda eu não tô precisando, não, querido." Ela ainda não te conhece direito.' };
  }
  const key = desmontar ? 'feira-desmontar' : 'feira-vender';
  if (st[key] === day) return { text: desmontar ? '"Por hoje é só, querido. Amanhã tem mais."' : '"Já me ajudou hoje. Vai descansar, que amanhã tem mais."' };
  if (state.needs.energia < MIN_ENERGIA) return { text: 'Você está cansado demais para carregar caixote agora.' };
  const pay = desmontar ? { papelao: 2, manga: 1 } : { manga: 2 };
  for (const [id, q] of Object.entries(pay)) if (room(state.inventory, id) < q) return { text: 'Mochila cheia. Abra espaço antes de ajudar.' };
  const minutes = desmontar ? 40 : 60;
  passTime(state, minutes);
  const got = give(state, pay);
  st[key] = day;
  remember(state.npcs.neide.rel, PROFILE.neide, 'ajudou', state.time, 8);
  return {
    event: 'work', minutes,
    veil: desmontar ? 'Você ajuda a Neide a desmontar a barraca: empilha caixote, dobra a lona, varre o chão.'
      : 'Uma hora atrás do balcão: você arruma as frutas, ensaca, carrega caixote. A Neide conversa com cada freguês.',
    text: desmontar ? `"Leva esse papelão, que eu não vou usar." Você ganhou ${got}.` : `"Você leva jeito, hein?" A Neide te paga em fruta: ${got}.`,
  };
}

// ---------- Catar latinha / papelão em lixeiras ----------
// 20 min revirando; rende latinhas (e às vezes uma garrafa). A mesma lixeira só volta a render depois de umas horas.
// Se alguém que vive disso já está ali (t.rival), a pessoa deixa para ele.
function catar(state, t) {
  const st = store(state), key = 'cata:' + t.id;
  if (t.rival && npcAt(state, t.rival.npc, t.rival.spots, t.x, t.z, 3)) {
    return { text: t.rival.text };
  }
  if (t.after != null && hourOf(state.time) < t.after) return { text: t.early };
  if (st[key] > state.time) return { text: t.empty || 'Já reviraram essa lixeira há pouco. Melhor voltar mais tarde.' };
  if (state.needs.energia < MIN_ENERGIA) return { text: 'Você está cansado demais para isso agora.' };
  // Quanto rende: tabela da lixeira; de manhã cedo, depois da noite da Lapa, rende mais (t.morningBonus).
  const h = hourOf(state.time);
  const pay = {};
  for (const [id, [min, max]] of Object.entries(t.yields)) {
    let q = min + Math.floor(rand(state) * (max - min + 1));
    if (id === 'latinha' && t.morningBonus && h >= 5 && h < 11) q += t.morningBonus;
    if (q > 0) pay[id] = q;
  }
  const fits = Object.fromEntries(Object.entries(pay).map(([id, q]) => [id, Math.min(q, room(state.inventory, id))]).filter(([, q]) => q > 0));
  if (Object.keys(pay).length && !Object.keys(fits).length) return { text: 'Mochila cheia. Abra espaço antes.' };
  const minutes = t.minutes || 20;
  passTime(state, minutes);
  st[key] = state.time + (t.cooldownH || 6) * 60;
  const got = Object.keys(fits).length ? give(state, fits) : null;
  return {
    event: 'work', minutes, veil: t.veil,
    text: got ? `Você juntou ${got}.` : 'Nada que preste desta vez.',
  };
}

const KINDS = { feira, catar };

/** Executa a atividade do ponto de interesse. Retorna { text } (recusa, sem passar tempo) ou { event: 'work', minutes, veil, text }. */
export function runActivity(state, t) {
  const fn = KINDS[t.act];
  return fn ? fn(state, t) : { text: '' };
}
