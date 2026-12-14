import { NEEDS, RULES, MESSAGES, CAUSE_TEXT } from './config.js';
import { efeitos } from './substances.js';

const clamp = (v) => (v < 0 ? 0 : v > 100 ? 100 : v);

/**
 * Avança as necessidades por `hours` horas de jogo.
 * ctx: { running, resting: null | 'sentado' | 'dormindo', place: 'abrigo'|'papelao'|'chao', agasalho, chuva }
 * Retorna as causas que tiraram saúde neste intervalo.
 */
export function tickNeeds(state, hours, ctx = {}) {
  const n = state.needs;
  const sleeping = ctx.resting === 'dormindo';
  const slow = sleeping ? RULES.sleepDecayMult : 1;

  n.sede = clamp(n.sede - NEEDS.sede.decay * hours * slow);
  const eff = efeitos(state);   // 11.7a: cigarro, maconha e cocaína (docs/PLANO_11.7a.md)
  n.fome = clamp(n.fome - NEEDS.fome.decay * hours * slow * eff.fomeMult);

  if (sleeping) {
    let gain = RULES.sleepEnergy[ctx.place] ?? RULES.sleepEnergy.chao;
    if (ctx.agasalho && ctx.place !== 'abrigo') gain += RULES.agasalhoBonus;
    gain += eff.sleepBonus;   // maconha: dormir durante a onda rende um pouco mais
    n.energia = clamp(n.energia + gain * hours);
  } else if (ctx.resting === 'sentado') {
    n.energia = clamp(n.energia + RULES.sitEnergy * hours);
  } else {
    let loss = NEEDS.energia.decay * (ctx.running ? RULES.runEnergyMult : 1);
    if (n.fome < RULES.hungryBelow) loss *= RULES.hungryEnergyMult;
    if (ctx.chuva) loss *= RULES.rainEnergyMult;
    n.energia = clamp(n.energia - loss * eff.energiaMult * hours);
  }

  if (eff.driftEnergia) n.energia = clamp(n.energia + eff.driftEnergia * hours);   // queda da cocaína
  // Saúde: só cai por causas identificáveis
  const causes = [];
  if (eff.driftSaude) {   // queda da cocaína: dano próprio (não está em RULES.damage)
    const d = -eff.driftSaude * hours;
    n.saude = clamp(n.saude - d); state.health.causes.cocaina = (state.health.causes.cocaina || 0) + d;
  }
  if (n.sede <= 0) causes.push('sede');
  if (n.fome <= 0) causes.push('fome');
  if (n.energia <= 0) causes.push('exaustao');
  if (causes.length) {
    for (const c of causes) {
      const d = RULES.damage[c] * hours;
      n.saude = clamp(n.saude - d);
      state.health.causes[c] = (state.health.causes[c] || 0) + d;
    }
  } else if (!eff.driftSaude && n.sede > RULES.regenAbove && n.fome > RULES.regenAbove && n.energia > RULES.regenAbove) {
    const r = sleeping && ctx.place === 'abrigo' ? RULES.regenSleepAbrigo : RULES.regen;
    n.saude = clamp(n.saude + r * hours);
  }
  if (eff.driftSaude) causes.push('cocaina');   // só para explicar (alertsFor); o dano já foi aplicado acima
  return causes;
}

export function levelOf(need, value) {
  const c = NEEDS[need];
  return value <= c.crit ? 'critico' : value <= c.warn ? 'aviso' : 'ok';
}

export function levels(state) {
  const out = {};
  for (const k of Object.keys(NEEDS)) out[k] = levelOf(k, state.needs[k]);
  return out;
}

const RANK = { ok: 0, aviso: 1, critico: 2 };

/** Compara níveis antigos e novos; devolve mensagens só quando algo piora. */
export function alertsFor(prev, now, causes = []) {
  const msgs = [];
  for (const k of Object.keys(now)) {
    if (RANK[now[k]] <= RANK[prev[k] ?? 'ok']) continue;
    if (k === 'saude') {
      const why = causes.length ? ': ' + causes.map((c) => CAUSE_TEXT[c]).join(' e ') + '.' : '.';
      msgs.push({ need: k, level: now[k], text: MESSAGES.saude[now[k]] + why });
    } else {
      msgs.push({ need: k, level: now[k], text: MESSAGES[k][now[k]] });
    }
  }
  return msgs;
}

/** Efeito do cansaço no movimento. */
export function movementLimits(state) {
  const tired = state.needs.energia < RULES.lowEnergy;
  const e = efeitos(state);   // 11.7a: cocaína deixa correr mesmo exausto; maconha anda mais devagar
  return { canRun: !tired || e.canRun, speedMult: (tired && !e.canRun ? RULES.lowEnergySpeed : 1) * e.speedMult };
}

/** Explica, em texto, por que a saúde caiu (para o desmaio). */
export function explainHealthLoss(state) {
  const entries = Object.entries(state.health.causes).filter(([, v]) => v > 0.5).sort((a, b) => b[1] - a[1]);
  if (!entries.length) return 'Seu corpo chegou ao limite.';
  return 'Causas: ' + entries.map(([c, v]) => `${CAUSE_TEXT[c] || c} (−${Math.round(v)} de saúde)`).join(', ') + '.';
}
