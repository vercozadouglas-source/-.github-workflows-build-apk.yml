import * as THREE from 'three';
import { createActions, combineMove } from './input/actions.js';
import { initTouch } from './input/touch.js';
import { initKeyboard } from './input/keyboard.js';
import { createPlayer, updatePlayer } from './player/controller.js';
import { createFpCamera } from './camera/fpCamera.js';
import { LAPA, buildRegion } from './world/region.js';
import { createSectorManager } from './world/sectorManager.js';
import { createLocationToast } from './ui/locationToast.js';
import { loadSettings, saveSettings, DEFAULTS } from './settings/settings.js';
import { applyQuality, ORDER, PRESETS } from './settings/quality.js';
import { createPerfOverlay } from './ui/perfOverlay.js';
import { enterLandscape } from './ui/orientation.js';
import { createGameplay, createState } from './core/gameplay.js';
import { createAudio } from './audio/audio.js';
import { makeSave, writeSave, readSave, summary, eraseAll } from './save/save.js';
import { createDialog } from './ui/dialog.js';
import { hourOf, setTimeRate } from './core/clock.js';
import { isGaroa } from './events/events.js';
import { ICONS } from './ui/icons.js';

const $ = (id) => document.getElementById(id);
const settings = loadSettings();
setTimeRate(settings.timeRate);

// Renderização
const renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: false, powerPreference: 'high-performance' });
const camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.05, 70);

// Mundo
const status = $('start-status');
const world = buildRegion(LAPA, 'assets/textures/', (done, total, failed) => {
  status.textContent = failed ? `textura não carregou: ${failed}` : (done < total ? `texturas ${done}/${total}` : 'pronto');
});
const { scene, colliders, spawn } = world;
const sectorMgr = createSectorManager(world.sectors);
const toast = createLocationToast($('place'));

// Estado (dados) separado da renderização
const actions = createActions();
const player = createPlayer(spawn.x, spawn.y, spawn.z, spawn.yaw);
const fpCam = createFpCamera(camera, player);

initTouch($('touch'), actions, settings, { stick: $('stick'), knob: $('knob') });
initKeyboard(actions);

// Áudio provisório (sintetizado) e jogo
const audio = createAudio(settings);
let playing = false;
const settingsPanel = $('settings');
const game = createGameplay({ $, world, scene, player, actions, camera, sfx: (n) => audio.sfx(n), extraPause: () => !settingsPanel.hidden });
const dialog = createDialog($('dialog'));

// Configurações (no menu e no jogo)
$('btn-opts').innerHTML = ICONS.gear;
const qBtn = $('btn-quality');
function setQuality(name, persist = true) {
  const q = applyQuality(name, { renderer, camera, scene });
  settings.quality = name; if (persist) saveSettings(settings);
  qBtn.textContent = q.label;
  perf?.reset();
}
qBtn.addEventListener('click', () => { audio.sfx('click'); setQuality(ORDER[(ORDER.indexOf(settings.quality) + 1) % ORDER.length]); });
const vol = $('vol'), sens = $('sens');
function syncSettingsUi() {
  qBtn.textContent = PRESETS[settings.quality]?.label || settings.quality;
  vol.value = settings.volume; $('vol-val').textContent = Math.round(settings.volume * 100) + '%';
  sens.value = settings.lookSensitivity; $('sens-val').textContent = settings.lookSensitivity.toFixed(1) + '×';
  $('btn-perf').textContent = perf.visible ? 'Esconder' : 'Mostrar';
  $('btn-rate').textContent = settings.timeRate === 1 ? '1 min por segundo (original)' : '1,5 min por segundo';
}
$('btn-rate').addEventListener('click', () => {
  audio.sfx('click');
  settings.timeRate = setTimeRate(settings.timeRate === 1 ? 1.5 : 1); saveSettings(settings); syncSettingsUi();
});
vol.addEventListener('input', () => { audio.setVolume(+vol.value); saveSettings(settings); syncSettingsUi(); });
vol.addEventListener('change', () => audio.sfx('click'));
sens.addEventListener('input', () => { settings.lookSensitivity = +sens.value; saveSettings(settings); syncSettingsUi(); });
function openSettings(inGame) {
  settingsPanel.querySelector('.ingame').hidden = !inGame;
  syncSettingsUi();
  settingsPanel.hidden = false;
}
settingsPanel.querySelector('[data-act=close]').addEventListener('click', () => { settingsPanel.hidden = true; });
$('btn-opts').addEventListener('click', () => { audio.sfx('click'); openSettings(true); });

// Desempenho
const perf = createPerfOverlay({
  panel: $('perf-panel'), text: $('perf-text'), copyBtn: $('btn-copy'),
  renderer, getQuality: () => PRESETS[settings.quality]?.label || settings.quality,
  getExtra: () => `setores visíveis ${sectorMgr.stats.visible}/${world.sectors.length} · colisores ${colliders.length} · local ${sectorMgr.current?.name || '-'}`,
});
perf.visible = settings.showPerf;
$('btn-perf').addEventListener('click', () => {
  perf.visible = !perf.visible; settings.showPerf = perf.visible; saveSettings(settings); syncSettingsUi();
});

function resize() {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();
setQuality(PRESETS[settings.quality] ? settings.quality : 'medio', false);   // só grava quando o jogador muda algo

// Salvamento: automático a cada minuto, depois de momentos importantes e ao sair do app.
const AUTOSAVE_S = 60;
let autosave = AUTOSAVE_S;
function save() {
  if (!playing) return null;
  const r = writeSave(makeSave(game.state, game.safePoint(), sectorMgr.current?.name || ''));
  autosave = AUTOSAVE_S;
  return r;
}
addEventListener('visibilitychange', () => {
  if (document.hidden) { save(); audio.suspend(); } else audio.resume();
});
addEventListener('pagehide', () => save());

// Menu inicial
const menu = $('menu'), btnContinue = $('btn-continue');
let menuT = 0;
function refreshMenu() {
  const r = readSave();
  btnContinue.disabled = r.status !== 'ok';
  $('save-info').textContent = r.status === 'ok' ? summary(r.data) : r.status === 'invalido' ? `jogo salvo com problema: ${r.reason}` : 'sem jogo salvo';
  return r;
}
async function startGame(data) {
  audio.unlock(); audio.sfx('click');
  game.load(data ? data.state : createState(), data ? data.player : { x: spawn.x, y: spawn.y, z: spawn.z, yaw: spawn.yaw });
  fpCam.snap?.();
  menu.hidden = true; settingsPanel.hidden = true;
  playing = true; document.body.classList.add('playing');
  perf.reset();
  await enterLandscape();
  resize();
  sectorMgr.update(1, player.pos, camera.far + 10);
  if (sectorMgr.current) toast.show(sectorMgr.current.name);
  save();   // um jogo novo já fica salvo
}
function backToMenu() {
  save();
  playing = false; document.body.classList.remove('playing'); settingsPanel.hidden = true; menuT = 0;
  refreshMenu();
  menu.hidden = false;
}
menu.addEventListener('pointerdown', () => audio.unlock());
btnContinue.addEventListener('click', () => { const r = refreshMenu(); if (r.status === 'ok') startGame(r.data); });
$('btn-new').addEventListener('click', async () => {
  const r = refreshMenu();
  if (r.status === 'ok') {
    audio.sfx('click');
    const yes = await dialog.show({ title: 'Começar de novo?', text: `Já existe um jogo salvo (${summary(r.data)}). Um jogo novo substitui esse progresso.`, button: 'Começar de novo', cancel: 'Cancelar', danger: true });
    if (!yes) return;
  }
  startGame(null);
});
$('btn-settings-menu').addEventListener('click', () => { audio.unlock(); audio.sfx('click'); openSettings(false); });
$('btn-menu').addEventListener('click', () => { audio.sfx('click'); backToMenu(); });
$('btn-erase').addEventListener('click', async () => {
  audio.sfx('click');
  const yes = await dialog.show({ title: 'Apagar todo o progresso?',
    text: 'Isto apaga deste aparelho: a partida salva (dia, lugar, necessidades e mochila), as relações com a Dona Cida, o Jorge e a Bia, o progresso da missão e as configurações. Não dá para desfazer.',
    button: 'Apagar tudo', cancel: 'Cancelar', danger: true });
  if (!yes) return;
  const r = eraseAll();
  Object.assign(settings, DEFAULTS);                 // configurações voltam ao padrão, sem gravar de novo
  setQuality(settings.quality, false); audio.setVolume(settings.volume); perf.visible = settings.showPerf; setTimeRate(settings.timeRate);
  refreshMenu();
  await dialog.show({ title: r.left.length ? 'Não deu para apagar tudo' : 'Progresso apagado',
    text: r.left.length ? `Ficaram ${r.left.length} registros. Tente de novo; se continuar, limpe os dados do app nas configurações do Android.`
      : (r.removed.length ? 'Nada deste jogo ficou guardado no aparelho. "Novo jogo" começa do zero.' : 'Não havia nada salvo neste aparelho.'),
    button: 'Ok' });
});
refreshMenu();

// Câmera do menu: passeio lento pela praça, olhando a escadaria.
function menuCamera(dt) {
  menuT += dt;
  const a = Math.sin(menuT * 0.045);
  camera.position.set(a * 9, 2.3 + 0.4 * Math.sin(menuT * 0.07), 7 - Math.abs(a) * 2);
  camera.lookAt(a * 3, 4.2, -16);
}

// Loop
const STEP = 1 / 60;
let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dtMs = now - last; last = now;
  const dt = Math.min(dtMs / 1000, 0.1);
  if (playing && !game.paused()) {
    combineMove(actions);
    game.beforeMove();
    // Subpassos fixos: colisão estável mesmo com frames lentos.
    let left = dt;
    while (left > 1e-6) {
      const h = Math.min(STEP, left);
      updatePlayer(player, actions, colliders, h);
      left -= h;
    }
  } else {
    actions.lookDX = actions.lookDY = 0;
  }
  if (playing) {
    game.update(dt, now);
    fpCam.update(dt, settings);
    if (game.takeCheckpoint()) save();
    autosave -= dt;
    if (autosave <= 0 && !game.paused()) save();
    const t = game.state.time, h = hourOf(t);
    audio.setScene(sectorMgr.current?.id, h >= 20 || h < 5, isGaroa(game.state, t));
    if (!game.paused()) audio.update(dt, { moving: player.speed > 0.3, running: player.speed > 2.4, onGround: player.onGround });
  } else {
    menuCamera(dt);
    audio.setScene('menu', false, false);
    audio.update(dt);
  }
  const entered = sectorMgr.update(dt, playing ? player.pos : camera.position, camera.far + 10);
  if (entered && playing) toast.show(entered.name);
  renderer.render(scene, camera);
  if (playing) perf.frame(dtMs, now);
}
requestAnimationFrame(frame);

// Ganchos de depuração (inspeção no console / testes automatizados)
window.SMU = { player, actions, renderer, settings, colliders, sectorMgr, perf, world, setQuality, game, audio, save, get playing() { return playing; } };
