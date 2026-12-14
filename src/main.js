import * as THREE from 'three';
import { createActions, combineMove } from './input/actions.js';
import { initTouch } from './input/touch.js';
import { initKeyboard } from './input/keyboard.js';
import { createPlayer, updatePlayer } from './player/controller.js';
import { createFpCamera } from './camera/fpCamera.js';
import { buildRegion, disposeRegion, applyDaylight, applyWeatherFx } from './world/region.js';
import { coverAt as weatherCover, weatherAt, precipAt, wetnessAt } from './weather/weather.js';
import { setCloudTime } from './world/sky.js';
import { REGIONS, DEFAULT_REGION, regionDef } from './world/regions.js';
import { createMaterials } from './world/textures.js';
import { createSectorManager } from './world/sectorManager.js';
import { createLocationToast } from './ui/locationToast.js';
import { loadSettings, saveSettings, DEFAULTS } from './settings/settings.js';
import { applyQuality, applyFog, ORDER, PRESETS } from './settings/quality.js';
import { createPerfOverlay } from './ui/perfOverlay.js';
import { enterLandscape } from './ui/orientation.js';
import { createGameplay, createState } from './core/gameplay.js';
import { createAudio } from './audio/audio.js';
import { makeSave, writeSave, readSave, summary, eraseAll } from './save/save.js';
import { createDialog } from './ui/dialog.js';
import { hourOf, setTimeRate, formatClock } from './core/clock.js';
import { isGaroa } from './events/events.js';
import { ICONS } from './ui/icons.js';
import { setRigOverride } from './npc/view/looks.js';

const $ = (id) => document.getElementById(id);
const settings = loadSettings();
setTimeRate(settings.timeRate);

// Renderização
// O Three.js atual precisa de WebGL2. Sem ele, explica em vez de travar.
function fatal(title, text, button) {
  const f = $('fatal');
  f.querySelector('h2').textContent = title; f.querySelector('p').textContent = text;
  const b = f.querySelector('button'); b.hidden = !button; if (button) { b.textContent = button.label; b.onclick = button.run; }
  f.hidden = false;
}
let renderer;
try {
  if (!document.createElement('canvas').getContext('webgl2')) throw new Error('sem WebGL2');
  renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: false, powerPreference: 'high-performance' });
} catch (e) {
  fatal('Este aparelho não consegue mostrar o jogo', 'O jogo precisa de gráficos 3D (WebGL2), que este aparelho ou navegador não oferece. Atualize o "Android System WebView" (ou o Chrome) pela Play Store e abra de novo.');
  throw e;
}
const camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.05, 70);

// Mundo: texturas carregadas uma vez; só a região atual fica montada (ao viajar, a anterior é desmontada).
const status = $('start-status');
const mats = createMaterials('assets/textures/', (done, total, failed) => {
  status.textContent = failed ? `textura não carregou: ${failed}` : (done < total ? `texturas ${done}/${total}` : 'pronto');
});
let world = null, sectorMgr = null, game = null;
const MENU_TIME = 16.6 * 60;
// Nuvens e chuva (11.2a/b): recalculadas uma vez por minuto de jogo. Só leem o tempo já sorteado (não sorteiam).
let coverMin = null, cover = 0, rainNow = 0, precip = { kind: null, k: 0 }, wet = 0, coverOverride = null, rainOverride = null, precipOverride = null;
function refreshWeather(t) {
  const m = Math.floor(t);
  if (m !== coverMin) {
    coverMin = m; cover = weatherCover(game.state, t); rainNow = weatherAt(game.state, t).rain;
    precip = precipAt(game.state, t); wet = wetnessAt(game.state, t);
  }
}
function coverAt(t) { refreshWeather(t); return coverOverride ?? cover; }
// Neblina e luz: chuva conta inteira, garoa pela metade (fog leve, 11.2c)
function rainLevel(t) { refreshWeather(t); const p = precipOverride ?? precip; return rainOverride ?? (p.kind === 'garoa' ? p.k * 0.5 : rainNow); }
const skyCtx = { hour: 12, rain: 0, cover: 0, night: false };
function rainBudget() { return settings.rainFx === false ? 0 : (PRESETS[settings.quality] || PRESETS.medio).rain; }
const DBS = new THREE.Vector2();   // o menu mostra a praça numa tarde dourada
function useRegion(id) {
  const def = regionDef(id);
  if (world?.id === def.id) return world;
  if (world) { game?.unbindRegion(); disposeRegion(world); }
  world = buildRegion(def, mats);
  sectorMgr = createSectorManager(world.sectors);
  applyFog(world.scene, settings.quality);
  world.rain.setBudget(rainBudget());
  world.skyLife.setPixelScale(renderer.getPixelRatio());
  game?.bindRegion(world);
  return world;
}
useRegion(DEFAULT_REGION);
const toast = createLocationToast($('place'));

// Estado (dados) separado da renderização
const actions = createActions();
const spawn = world.spawn;
const player = createPlayer(spawn.x, spawn.y, spawn.z, spawn.yaw);
const fpCam = createFpCamera(camera, player);

initTouch($('touch'), actions, settings, { stick: $('stick'), knob: $('knob') });
initKeyboard(actions);

// Áudio provisório (sintetizado) e jogo
const audio = createAudio(settings);
let playing = false;
const settingsPanel = $('settings');
game = createGameplay({ $, player, actions, camera, sfx: (n) => audio.sfx(n), extraPause: () => !settingsPanel.hidden || !$('fatal').hidden,
  onTravel: (id) => useRegion(id) });
game.bindRegion(world);
const dialog = createDialog($('dialog'));

// Configurações (no menu e no jogo)
$('btn-opts').innerHTML = ICONS.gear;
const qBtn = $('btn-quality');
function setQuality(name, persist = true) {
  const q = applyQuality(name, { renderer, camera, scene: world.scene });
  world.fogRain = null;                                   // neblina da chuva é reaplicada no próximo quadro
  settings.quality = name; if (persist) saveSettings(settings);
  world.rain?.setBudget(rainBudget());
  world.skyLife?.setPixelScale(renderer.getPixelRatio());
  qBtn.textContent = q.label;
  perf?.reset();
}
qBtn.addEventListener('click', () => { audio.sfx('click'); setQuality(ORDER[(ORDER.indexOf(settings.quality) + 1) % ORDER.length]); syncSettingsUi(); });
const vol = $('vol'), sens = $('sens');
function syncSettingsUi() {
  qBtn.textContent = PRESETS[settings.quality]?.label || settings.quality;
  vol.value = settings.volume; $('vol-val').textContent = Math.round(settings.volume * 100) + '%';
  sens.value = settings.lookSensitivity; $('sens-val').textContent = settings.lookSensitivity.toFixed(1) + '×';
  $('btn-perf').textContent = perf.visible ? 'Esconder' : 'Mostrar';
  $('btn-rate').textContent = settings.timeRate === 1 ? '1 min por segundo (original)' : '1,5 min por segundo';
  $('btn-rainfx').textContent = settings.rainFx === false ? 'Desligadas' : (PRESETS[settings.quality] || PRESETS.medio).rain ? 'Ligadas' : 'Desligadas (qualidade baixa)';
}
$('btn-rainfx').addEventListener('click', () => {
  audio.sfx('click');
  settings.rainFx = settings.rainFx === false; saveSettings(settings); world.rain?.setBudget(rainBudget()); syncSettingsUi();
});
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
  getExtra: () => `hora de jogo ${formatClock(game.state.time)} (só depuração) · região ${world.name} · setores visíveis ${sectorMgr.stats.visible}/${world.sectors.length} · colisores ${world.colliders.length} · local ${sectorMgr.current?.name || '-'}`,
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

// O Android pode descartar a parte gráfica quando o app vai para o fundo. Salva na hora e tenta recuperar;
// se não voltar em 4 s, oferece recarregar (o "Continuar" do menu retoma do ponto salvo).
let lostTimer = 0;
renderer.domElement.addEventListener('webglcontextlost', (e) => {
  e.preventDefault();
  save();
  fatal('Recuperando a tela do jogo…', 'O sistema interrompeu os gráficos. Seu progresso foi salvo.');
  clearTimeout(lostTimer);
  lostTimer = setTimeout(() => fatal('A tela do jogo não voltou', 'Seu progresso foi salvo. Recarregue e toque em "Continuar" no menu.', { label: 'Recarregar', run: () => location.reload() }), 4000);
});
renderer.domElement.addEventListener('webglcontextrestored', () => {
  clearTimeout(lostTimer);
  $('fatal').hidden = true;
  setQuality(settings.quality, false); resize();
});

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
  // Região do save (saves antigos: Lapa). Região que não existe mais: volta ao começo da Lapa.
  const known = data && REGIONS[data.state.region || DEFAULT_REGION];
  const st = data ? data.state : createState();
  if (data && !known) st.region = DEFAULT_REGION;
  useRegion(st.region || DEFAULT_REGION);
  const sp = world.spawn;
  game.load(st, known ? data.player : { x: sp.x, y: sp.y, z: sp.z, yaw: sp.yaw });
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
  useRegion(DEFAULT_REGION);   // o menu passeia pela praça da Lapa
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

// Botão voltar do Android (só no APK): fecha o que estiver aberto; no jogo abre as configurações (pausa);
// no menu, minimiza o app (não fecha, não perde nada).
const CapApp = window.Capacitor?.Plugins?.App;
CapApp?.addListener('backButton', () => {
  const dlg = $('dialog');
  if (!dlg.hidden) { const c = dlg.querySelector('.cancel'); if (!c.hidden) c.click(); return; }
  if (!settingsPanel.hidden) { settingsPanel.hidden = true; return; }
  if (playing) { if (!game.back()) openSettings(true); return; }
  CapApp.minimizeApp();
});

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
      updatePlayer(player, actions, world.colliders, h);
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
    // Som da água: garoa = 1 (como antes), chuva até 2 (11.2b)
    audio.setScene(sectorMgr.current?.id, h >= 20 || h < 5, isGaroa(game.state, t) ? 1 : Math.round(rainLevel(t) * 20) / 10);
    if (!game.paused()) audio.update(dt, { moving: player.speed > 0.3, running: player.speed > 2.4, onGround: player.onGround });
  } else {
    menuCamera(dt);
    audio.setScene('menu', false, 0);
    audio.update(dt);
  }
  const entered = sectorMgr.update(dt, playing ? player.pos : camera.position, camera.far + 10);
  if (entered && playing) toast.show(entered.name);
  const tGame = playing ? game.state.time : MENU_TIME;
  const rainV = rainLevel(tGame);
  const lightMin = world.lastLightMin;
  applyDaylight(world, tGame, coverAt(tGame), rainV);
  if (world.lastLightMin !== lightMin || world.lastL === null) {        // uma vez por minuto de jogo: gotas e chão molhado
    const p = playing ? (precipOverride ?? precip) : { kind: null, k: 0 };
    applyWeatherFx(world, p, playing ? (precipOverride ? precipOverride.k : wet) : 0);
  }
  world.rain?.update(now / 1000, camera.position);
  // Pássaros e aviões (11.3): só visual; o contexto (hora, chuva, nuvens) muda uma vez por minuto de jogo
  const pNow = playing ? (precipOverride ?? precip) : { k: 0 };
  skyCtx.hour = (tGame % 1440) / 60; skyCtx.rain = pNow.k; skyCtx.cover = coverAt(tGame); skyCtx.night = (world.lastL?.nightW ?? 0) > 0.5;
  world.skyLife?.update(Math.min(dt, 0.1), camera.position, skyCtx, playing && game.paused());
  if (world.fogRain !== rainV) { world.fogRain = rainV; applyFog(world.scene, settings.quality, rainV); }   // chuva aproxima um pouco a neblina
  if (!playing) setCloudTime(world.sky, MENU_TIME + now * 0.0015);   // no menu as nuvens andam no ritmo padrão
  world.sky.position.copy(camera.position);
  world.city?.setView(renderer.getDrawingBufferSize(DBS).y * 0.5 * camera.projectionMatrix.elements[5], camera.far);
  renderer.render(world.scene, camera);
  if (playing) perf.frame(dtMs, now);
}
requestAnimationFrame(frame);

// Ganchos de depuração (inspeção no console / testes automatizados)
window.SMU = { setRig: setRigOverride, player, camera, actions, renderer, settings, perf, setQuality, game, audio, save, useRegion,
  setCover: (v) => { coverOverride = v; }, setRain: (v) => { rainOverride = v; },
  setPrecip: (p) => { precipOverride = p; if (world) world.lastLightMin = null; }, get cover() { return coverAt(playing ? game.state.time : MENU_TIME); },
  get world() { return world; }, get colliders() { return world.colliders; }, get sectorMgr() { return sectorMgr; }, get playing() { return playing; } };
