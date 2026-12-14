import { ITEMS, qty } from '../inventory/items.js';
import { RECIPES, canCraft } from '../crafting/recipes.js';
import { levels } from '../needs/needs.js';
import { ICONS } from './icons.js';
import { RULES } from '../needs/config.js';
import { fmtMoney, moneyOf } from '../economy/money.js';

const NAMES = { sede: 'Sede', fome: 'Fome', energia: 'Energia', saude: 'Saúde' };
const LV = { ok: '', aviso: 'atenção', critico: 'crítico' };

// Mochila: necessidades em detalhe, itens (usar/descartar), receitas e "dormir aqui".
export function createInventoryPanel(root, { onUse, onDiscard, onCraft, onSleepHere, sleepLabel, journal = () => [] }) {
  let selected = null, state = null;

  function effects(s) {
    const out = [];
    const n = s.needs;
    if (n.energia < RULES.lowEnergy) out.push('Cansado demais para correr.');
    if (n.fome < RULES.hungryBelow) out.push('A fome faz você cansar mais rápido.');
    if (n.sede <= 0) out.push('Sem água: a saúde está caindo.');
    if (n.fome <= 0) out.push('Sem comida: a saúde está caindo.');
    return out;
  }

  function render() {
    const s = state, lv = levels(s);
    const needs = Object.keys(NAMES).map((k) => `
      <div class="nrow" data-level="${lv[k]}">${ICONS[k]}<b>${NAMES[k]}</b>
        <span class="bar"><i style="width:${Math.round(s.needs[k])}%"></i></span><span class="num">${Math.round(s.needs[k])}</span><small>${LV[lv[k]]}</small></div>`).join('');
    const eff = effects(s).map((e) => `<li>${e}</li>`).join('');
    const slots = [];
    for (let i = 0; i < s.inventory.slots; i++) {
      const it = s.inventory.items[i];
      slots.push(it
        ? `<button class="slot${selected === i ? ' sel' : ''}" data-i="${i}" type="button"><span class="dot" style="background:#${ITEMS[it.id].color.toString(16).padStart(6, '0')}"></span>${ITEMS[it.id].name}${it.qty > 1 ? ` <b>×${it.qty}</b>` : ''}</button>`
        : `<div class="slot empty"></div>`);
    }
    const it = selected != null ? s.inventory.items[selected] : null;
    const def = it && ITEMS[it.id];
    const detail = def ? `<div class="detail"><b>${def.name}</b><p>${def.desc || ''}</p>
        ${def.use ? `<button type="button" data-act="use">${def.verb}</button>` : ''}
        <button type="button" data-act="discard" class="ghost">Descartar</button></div>`
      : `<div class="detail muted"><p>Toque num item para ver o que dá para fazer.</p></div>`;
    const recipes = RECIPES.map((r) => {
      const c = canCraft(s, r);
      const need = Object.entries(r.needs).map(([id, q]) => qty(id, q)).join(' + ');
      return `<div class="recipe"><div><b>${r.name}</b><small>${need}</small><p>${r.desc}</p></div>
        <button type="button" data-craft="${r.id}" ${c.ok ? '' : 'disabled'}>${c.ok ? 'Fazer' : c.why}</button></div>`;
    }).join('');
    const missions = journal().map((j) => `<div class="journal"><p><b>${j.title}</b>${j.done ? ' <span class="done">· concluída</span>' : ''}</p>
        ${j.objective ? `<p>${j.objective}</p>` : ''}${j.log.length ? `<ul>${j.log.slice(-4).map((l) => `<li>${l}</li>`).join('')}</ul>` : ''}</div>`).join('');
    root.querySelector('.body').innerHTML = `
      ${missions ? `<section><h3>Objetivo</h3>${missions}</section>` : ''}
      <section><h3>Como você está</h3>${needs}${eff ? `<ul class="eff">${eff}</ul>` : ''}
        <button type="button" data-act="sleep" class="ghost">${sleepLabel(s)}</button></section>
      <section><h3>Mochila (${s.inventory.items.length}/${s.inventory.slots}) · <span class="money">${fmtMoney(moneyOf(s))}</span></h3><div class="slots">${slots.join('')}</div>${detail}</section>
      <section><h3>Improvisar</h3>${recipes}</section>`;
  }

  root.addEventListener('click', (e) => {
    const t = e.target.closest('button');
    if (!t || !state) return;
    if (t.dataset.i != null) { selected = +t.dataset.i; render(); return; }
    if (t.dataset.craft) { onCraft(t.dataset.craft); selected = null; render(); return; }
    const it = selected != null ? state.inventory.items[selected] : null;
    if (t.dataset.act === 'use' && it) { onUse(it.id); if (!state.inventory.items[selected]) selected = null; render(); }
    else if (t.dataset.act === 'discard' && it) { onDiscard(it.id); if (!state.inventory.items[selected]) selected = null; render(); }
    else if (t.dataset.act === 'sleep') { onSleepHere(); }
    else if (t.dataset.act === 'close') { api.close(); }
  });

  const api = {
    get open() { return !root.hidden; },
    show(s) { state = s; selected = null; render(); root.hidden = false; },
    refresh() { if (!root.hidden) render(); },
    close() { root.hidden = true; },
  };
  return api;
}
