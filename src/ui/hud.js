import { ICONS } from './icons.js';
import { formatClock } from '../core/clock.js';
import { levels } from '../needs/needs.js';

const NAMES = { sede: 'Sede', fome: 'Fome', energia: 'Energia', saude: 'Saúde' };
const KEYS = ['sede', 'fome', 'energia', 'saude'];
const SHOW_AFTER_CHANGE = 3500; // ms visível depois de melhorar

// HUD contextual: relógio discreto; necessidades só aparecem quando importam; um botão de ação.
export function createHud({ clock, needs, msg, action, objective }) {
  needs.innerHTML = KEYS.map((k) => `<div class="need" id="need-${k}" hidden>${ICONS[k]}<span class="bar"><i></i></span></div>`).join('');
  const chips = Object.fromEntries(KEYS.map((k) => [k, needs.querySelector('#need-' + k)]));
  for (const k of KEYS) chips[k].setAttribute('aria-label', NAMES[k]);
  const last = {}, shownAt = {};
  let clockText = '', queue = [], msgTimer = 0, onAction = null, objText = null;

  // Objetivo: aparece como aviso quando muda; depois fica só um botão discreto que mostra de novo.
  objective?.addEventListener('click', () => { if (objText) api.message('Objetivo: ' + objText); });

  action.addEventListener('click', () => onAction?.());

  function nextMsg() {
    if (!queue.length) { msg.classList.remove('on'); return; }
    const m = queue.shift();
    msg.textContent = m.text;
    msg.dataset.level = m.level || '';
    msg.classList.add('on');
    clearTimeout(msgTimer);
    msgTimer = setTimeout(nextMsg, Math.max(3000, m.text.length * 60));
  }

  const api = {
    update(state, now) {
      const t = formatClock(state.time);
      if (t !== clockText) { clock.textContent = t; clockText = t; }
      const lv = levels(state);
      for (const k of KEYS) {
        const v = state.needs[k];
        if (last[k] !== undefined && v > last[k] + 0.5) shownAt[k] = now;
        last[k] = v;
        const show = lv[k] !== 'ok' || now - (shownAt[k] || -1e9) < SHOW_AFTER_CHANGE;
        const c = chips[k];
        if (c.hidden === show) c.hidden = !show;
        if (show) {
          c.dataset.level = lv[k];
          c.firstElementChild.nextElementSibling.firstElementChild.style.width = Math.round(v) + '%';
        }
      }
    },
    // Avisos (com nível) entram na fila; respostas a ações (sem nível) aparecem na hora.
    message(text, level) {
      if (!text) return;
      if (!level) { queue.unshift({ text }); nextMsg(); return; }
      queue.push({ text, level });
      if (queue.length > 3) queue.shift();
      if (!msg.classList.contains('on')) nextMsg();
    },
    setAction(label, fn) {
      onAction = fn;
      if (!label) { action.hidden = true; return; }
      if (action.textContent !== label) action.textContent = label;
      action.hidden = false;
    },
    /** Limpa mensagens e objetivo (ao carregar outro estado). */
    reset() {
      queue = []; clearTimeout(msgTimer); msg.classList.remove('on');
      objText = null; if (objective) objective.hidden = true;
      for (const k of KEYS) { delete last[k]; delete shownAt[k]; }
    },
    /** undefined = não mexe (ex.: durante o sono); null = sem objetivo. */
    setObjective(text) {
      if (text === undefined || text === objText) return;
      objText = text;
      if (objective) objective.hidden = !text;
      queue = queue.filter((m) => m.level !== 'objetivo');   // objetivo antigo na fila não vale mais
      if (text) api.message('Objetivo: ' + text, 'objetivo');
    },
  };
  return api;
}
