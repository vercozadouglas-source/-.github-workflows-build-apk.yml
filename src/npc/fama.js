import { dayOf } from '../core/clock.js';
import { REDE } from './data/rede.js';

// Fama local (11.7 R1, docs/PLANO_11.7_11.8.md E1). A rua passa a saber o que o jogador fez, por fatos, sem barra moral.
// state.fama[regiao] = [{ id, fato, t, vitima, nome, viu: [ids], rep }], no máximo 12 por região. Save antigo sem o campo: a rua não sabe de nada.
// Quem sabe: quem viu e a vítima (marcas diretas, R2); os conhecidos da vítima ou de quem viu, a partir do dia seguinte; no fato 'mesmoDia',
// toda a rua (quem vive em situação de rua na região), no mesmo dia. O resto é cálculo puro pelo tempo: nada roda por dia.
// valor = o que o fato mexe (honestidade, lealdade, discricao, bondade); sinal = +1 bom / −1 ruim; dur/durRep = dias na fama (repetido dura mais).

export const FATOS = {
  'devolveu-pochete': { valor: 'honestidade', sinal: 1, dur: 10, durRep: 20, alcance: 'diaSeguinte' },
  'pagou-fiado':      { valor: 'honestidade', sinal: 1, dur: 7, durRep: 14, alcance: 'diaSeguinte' },
  'calote':           { valor: 'honestidade', sinal: -1, dur: 7, durRep: 14, alcance: 'diaSeguinte' },
  'ajudou':           { valor: 'bondade', sinal: 1, dur: 7, durRep: 14, alcance: 'diaSeguinte' },
  'furtou-banca':     { valor: 'honestidade', sinal: -1, dur: 7, durRep: 14, alcance: 'diaSeguinte' },
  'furtou-bolso':     { valor: 'honestidade', sinal: -1, dur: 7, durRep: 14, alcance: 'diaSeguinte' },
  'furtou-da-rua':    { valor: 'lealdade', sinal: -1, dur: 14, durRep: 21, alcance: 'mesmoDia' },
  'suspeito':         { valor: 'lealdade', sinal: -1, dur: 5, durRep: 5, alcance: 'mesmoDia' },
};
const MAX_POR_REGIAO = 12, PESO = 8, LIMITE = 30;
export const valoresDe = (id) => REDE[id]?.valores || { honestidade: 1 };

/** Registra um fato na região. `viu` = quem presenciou; `vitima` = id de quem foi afetado (ou null). Repetir o mesmo fato ainda ativo o marca como reincidente. */
export function registraFato(state, { regiao = state.region || 'lapa', fato, vitima = null, nome = '', viu = [], t = state.time }) {
  if (!FATOS[fato]) throw new Error('fato desconhecido: ' + fato);
  const fama = ((state.fama ||= {})[regiao] ||= []);
  const antes = fama.find((f) => f.fato === fato && f.vitima === vitima && ativo(f, t));
  if (antes) antes.rep = true;
  state.famaN = (state.famaN || 0) + 1;
  const f = { id: state.famaN, fato, t, vitima, nome, viu: [...new Set(viu)], rep: !!antes };
  fama.push(f);
  while (fama.length > MAX_POR_REGIAO) fama.shift();
  return f;
}

/** O fato ainda vale na fama? (reincidente dura mais.) */
export function ativo(f, now) { const d = FATOS[f.fato]; return !!d && now - f.t < (f.rep ? d.durRep : d.dur) * 1440; }

const conhecem = (a, b) => !!(REDE[a]?.conhece?.includes(b) || REDE[b]?.conhece?.includes(a));

/** `npcId` já sabe desse fato (por ter visto, por ser a vítima, ou por ter ouvido)? */
export function sabe(f, npcId, now) {
  if (f.viu.includes(npcId) || f.vitima === npcId) return true;
  if (FATOS[f.fato].alcance === 'mesmoDia') return !!REDE[npcId]?.rua;
  if (dayOf(now) <= dayOf(f.t)) return false;   // a conversa na rua leva até o dia seguinte
  return (f.vitima && conhecem(npcId, f.vitima)) || f.viu.some((v) => conhecem(npcId, v));
}
/** Direto = viu ou é a vítima (as marcas dessas pessoas são da R2); "ouvido" = soube pela rua. */
const direto = (f, npcId) => f.viu.includes(npcId) || f.vitima === npcId;

/** Fatos ativos da região que `npcId` ficou sabendo pela rua (não presenciou). */
export function ouvidos(state, npcId, now = state.time, regiao = state.region || 'lapa') {
  return (state.fama?.[regiao] || []).filter((f) => ativo(f, now) && !direto(f, npcId) && sabe(f, npcId, now));
}

/** Ajuste de confiança por fama, só para a faixa de humor (não grava nada): −30 a +30. */
export function ajusteFama(state, npcId, now = state.time) {
  const v = valoresDe(npcId); let a = 0;
  for (const f of ouvidos(state, npcId, now)) { const d = FATOS[f.fato]; a += d.sinal * (v[d.valor] ?? 0) * PESO; }
  return Math.max(-LIMITE, Math.min(LIMITE, a));
}

const FALAS = {
  'devolveu-pochete': { bom: ['Ouvi que você devolveu a pochete da {nome}. Gente assim a gente guarda.', 'A {nome} anda contando que você devolveu tudo, até a foto do filho.'] },
  'pagou-fiado': { bom: ['Soube que você pagou a {nome} direitinho. Isso conta.'] },
  'calote': { mau: ['Tão dizendo que ficou devendo pra {nome}. Eu prefiro ouvir a sua versão, mas tá pesando.'] },
  'ajudou': { bom: ['Falaram que você ajudou a {nome}. Obrigada por isso.'] },
  'furtou-banca': { mau: ['Sumiu coisa da {nome}, e tão falando de você. Não quero acreditar.'] },
  'furtou-bolso': { mau: ['Tão comentando por aí que você anda mexendo em bolso. Cuidado com o nome que a gente faz.'] },
  'furtou-da-rua': { mau: ['Mexeram nas coisas de gente daqui, e todo mundo tá de olho. Se foi você, a rua sabe.'] },
  'suspeito': { mau: ['Disseram que te viram perto do canto. Pode não ser nada, mas a rua tá desconfiada.'] },
};

/** Uma fala de comentário sobre algo que a rua contou, no máximo uma por conversa e uma vez por fato. Retorna '' se não há. */
export function comentario(state, npcId, rel, now = state.time) {
  const v = valoresDe(npcId), visto = (rel.flags.famaVista ||= []);
  for (const f of ouvidos(state, npcId, now)) {
    if (visto.includes(f.id)) continue;
    const d = FATOS[f.fato], peso = v[d.valor] ?? 0;
    visto.push(f.id); if (visto.length > 12) visto.shift();
    if (peso <= 0) continue;   // o que não pesa para ela, ela nem comenta
    const lista = FALAS[f.fato]?.[d.sinal > 0 ? 'bom' : 'mau']; if (!lista?.length) continue;
    return lista[f.id % lista.length].replace('{nome}', f.nome || 'pessoa');
  }
  return '';
}
