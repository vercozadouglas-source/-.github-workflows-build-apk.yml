// Configurações locais (localStorage, com tolerância a falhas).
const KEY = 'somaisum.settings.v1';
export const DEFAULTS = { quality: 'medio', lookSensitivity: 1, headBob: true, showPerf: false, volume: 0.7, timeRate: 1.5, rainFx: true };

export function loadSettings() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...DEFAULTS, ...JSON.parse(raw) };
  } catch (_) { /* armazenamento indisponível */ }
  return { ...DEFAULTS };
}

export function saveSettings(s) {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (_) { /* ignorado */ }
}
