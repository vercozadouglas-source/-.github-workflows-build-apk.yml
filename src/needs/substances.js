import { SUBST } from './config.js';

// Substâncias (11.7a, plano em docs/PLANO_11.7a.md D5 a D8). Estado em state.subst (criado ao primeiro uso; save antigo sem o campo vale "nunca usou").
// Só dados simples. O item é gasto em src/inventory/inventory.js; aqui ficam efeitos, dependência, risco e avisos.
// Regra do jogo: toda onda custa mais do que dá, e nada é necessário para progredir (missão, troca e atividade nenhuma pedem substância).

const slot = (state, id) => { const all = (state.subst ||= {}); return (all[id] ||= id === 'cocaina' ? { dep: 0, last: null, doses: [], usos: 0 } : id === 'cigarro' ? { dep: 0, last: null, usos: 0 } : { last: null, usos: 0 }); };
const hoursSince = (state, s) => (s?.last == null ? Infinity : (state.time - s.last) / 60);

/** Dependência agora (cai por dia sem usar). */
export function dependencia(state, id = 'cigarro') {
  const s = state.subst?.[id], c = SUBST[id];
  if (!s || !c?.depDecayPerDay) return 0;
  if (s.last == null) return s.dep ?? 0;
  return Math.max(0, (s.dep ?? 0) - c.depDecayPerDay * (state.time - s.last) / 1440);
}

/**
 * Efeitos que valem agora: { fomeMult, energiaMult, driftEnergia (por hora), driftSaude (por hora, causa cocaína),
 *   speedMult, canRun, sleepBonus, tint ('maconha' | 'coca' | 'queda' | ''), fov }.
 */
export function efeitos(state) {
  const e = { fomeMult: 1, energiaMult: 1, driftEnergia: 0, driftSaude: 0, speedMult: 1, canRun: false, sleepBonus: 0, tint: '', fov: 0 };
  const sub = state.subst;
  if (!sub) return e;
  const ci = SUBST.cigarro, hCig = hoursSince(state, sub.cigarro);
  if (hCig >= 0 && hCig < ci.fomeHours) e.fomeMult *= ci.fomeMult;
  if (hCig >= ci.fissuraHours && dependencia(state, 'cigarro') > ci.fissuraDep) e.energiaMult *= ci.fissuraEnergyMult;

  const ma = SUBST.maconha, hMac = hoursSince(state, sub.maconha);
  if (hMac >= 0 && hMac < ma.ondaH) { e.speedMult *= ma.speedMult; e.sleepBonus = ma.sleepBonus; e.tint = 'maconha'; }
  else if (hMac >= ma.ondaH && hMac < ma.ondaH + ma.laricaH) e.fomeMult *= ma.laricaFomeMult;

  const co = SUBST.cocaina, hCoc = hoursSince(state, sub.cocaina);
  if (hCoc >= 0 && hCoc < co.ondaH) { e.fomeMult *= co.fomeMult; e.canRun = true; e.fov = co.fov; e.tint = 'coca'; }
  else if (hCoc >= co.ondaH && hCoc < co.ondaH + co.quedaH) { e.driftEnergia = -co.quedaEnergia / co.quedaH; e.driftSaude = -co.quedaSaude / co.quedaH; e.tint = 'queda'; e.fomeMult *= co.quedaFomeMult; }
  if (hCoc >= co.fissuraFromH && hCoc < co.fissuraUntilH && dependencia(state, 'cocaina') > co.fissuraDep) e.energiaMult *= co.fissuraEnergyMult;
  return e;
}

/** Antes de gastar o item: devolve um aviso (texto) se a pessoa corre risco; usar de novo logo em seguida confirma. */
export function preUso(state, id) {
  if (id !== 'papelote') return null;
  const co = SUBST.cocaina, s = slot(state, 'cocaina');
  if (s.confirmarAte != null && state.time <= s.confirmarAte) return null;
  const nas4h = s.doses.filter((t) => state.time - t < co.desmaioH * 60).length;
  if (nas4h >= co.desmaioDoses) { s.confirmarAte = state.time + co.confirmaMin; return 'Você já usou duas vezes nas últimas horas. Se usar de novo agora, o coração pode não aguentar e você vai desmaiar. Se mesmo assim quiser, use outra vez.'; }
  if (hoursSince(state, s) < co.riscoH) { s.confirmarAte = state.time + co.confirmaMin; return 'Seu coração ainda está disparado da última. Outra dose agora faz muito mal: vai passar mal. Se mesmo assim quiser, use outra vez.'; }
  return null;
}

/** O item já foi gasto: aplica o que a substância faz (além do que `use` do item já aplicou). Retorna o texto extra. */
export function aplicarUso(state, id) {
  if (id === 'cigarro') {
    const s = slot(state, 'cigarro'), c = SUBST.cigarro;
    s.dep = Math.min(100, dependencia(state, 'cigarro') + c.dep); s.last = state.time; s.fissuraAvisada = false; s.usos++;
    causa(state, 'cigarro', c.saude);
    return 'A fome dá uma trégua, a garganta reclama.';
  }
  if (id === 'baseado') {
    const s = slot(state, 'maconha'); s.last = state.time; s.usos++; s.laricaAvisada = false;
    return 'A tela esquenta, o corpo pesa e o tempo anda mais devagar. Depois vem a fome.';
  }
  if (id === 'papelote') {
    const s = slot(state, 'cocaina'), co = SUBST.cocaina, n = state.needs;
    const nas4h = s.doses.filter((t) => state.time - t < co.desmaioH * 60).length, recente = hoursSince(state, s) < co.riscoH;
    s.dep = Math.min(100, dependencia(state, 'cocaina') + co.dep);
    s.doses = [...s.doses.filter((t) => state.time - t < 24 * 60), state.time]; s.last = state.time; s.usos++; s.queda = false; s.fissuraAvisada = false; s.confirmarAte = null;
    n.energia = Math.min(100, n.energia + co.energia);
    if (nas4h >= co.desmaioDoses) { causa(state, 'cocaina', 100); return 'O coração dispara além do que aguenta, a vista escurece e as pernas somem.'; }
    if (recente) { causa(state, 'cocaina', co.riscoSaude); return 'O coração dispara, as mãos tremem, falta o ar. Você se arrepende na hora (saúde −' + co.riscoSaude + ').'; }
    return 'Sobe rápido: o corpo acorda, a fome some, a cabeça corre. Daqui a pouco isso cobra.';
  }
  return '';
}

function causa(state, id, dano) {
  state.needs.saude = Math.max(0, state.needs.saude - dano);
  state.health.causes[id] = (state.health.causes[id] || 0) + dano;
}

/** Usado pelo tempo passando (tickNeeds): saúde perdida na queda da cocaína. */
export function registraCausa(state, id, dano) { state.health.causes[id] = (state.health.causes[id] || 0) + dano; }

/** Aviso antecipado do que vem (fissura, larica, queda). Uma vez por vez. Retorna { text } ou null. */
export function avisoFissura(state) {
  const sub = state.subst; if (!sub) return null;
  const ci = SUBST.cigarro, co = SUBST.cocaina, ma = SUBST.maconha;
  const cg = sub.cigarro;
  if (cg && cg.last != null && !cg.fissuraAvisada && hoursSince(state, cg) >= ci.fissuraHours && dependencia(state, 'cigarro') > ci.fissuraDep) {
    cg.fissuraAvisada = true;
    return { text: 'Você está com vontade de fumar e inquieto. Enquanto não fuma, cansa mais rápido. A vontade passa com os dias.' };
  }
  const m = sub.maconha;
  if (m && m.last != null && !m.laricaAvisada && hoursSince(state, m) >= ma.ondaH && hoursSince(state, m) < ma.ondaH + ma.laricaH) {
    m.laricaAvisada = true;
    return { text: 'A onda passou e bateu a larica: a fome vai cair mais rápido por umas horas.' };
  }
  const c = sub.cocaina;
  if (c && c.last != null) {
    const h = hoursSince(state, c);
    if (!c.queda && h >= co.ondaH && h < co.ondaH + co.quedaH) { c.queda = true; return { text: 'A onda passou. Agora o corpo cobra: cansaço forte e o coração acelerado por umas horas. Descansar, beber água e comer ajudam.' }; }
    if (!c.fissuraAvisada && h >= co.fissuraFromH && h < co.fissuraUntilH && dependencia(state, 'cocaina') > co.fissuraDep) {
      c.fissuraAvisada = true;
      return { text: 'Você sente uma vontade forte de usar de novo, e o corpo pesa. É dependência. Passa com o tempo, e tem quem ajude: o CAPS AD atende de graça.' };
    }
  }
  return null;
}

/** Para a tela: { tint, fov }. */
export function visual(state) { const e = efeitos(state); return { tint: e.tint, fov: e.fov }; }

/** "Alterado": usou cocaína nas últimas horas. A Kelly não deixa entrar no vão assim. */
export const alterado = (state) => hoursSince(state, state.subst?.cocaina) < SUBST.cocaina.alteradoH;
/** Cheiro de maconha em quem fumou há pouco (a Dona Cida comenta). */
export const cheiraMaconha = (state) => hoursSince(state, state.subst?.maconha) < SUBST.maconha.ondaH + SUBST.maconha.cheiraH;

// compatibilidade com a V3
export const fumar = (state) => aplicarUso(state, 'cigarro');
