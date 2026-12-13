import * as THREE from 'three';
import { createActions, combineMove } from './input/actions.js';
import { initTouch } from './input/touch.js';
import { initKeyboard } from './input/keyboard.js';
import { createPlayer, updatePlayer } from './player/controller.js';
import { createFpCamera } from './camera/fpCamera.js';
import { LAPA, buildRegion } from './world/region.js';
import { createSectorManager } from './world/sectorManager.js';
import { createLocationToast } from './ui/locationToast.js';
import { loadSettings, saveSettings } from './settings/settings.js';
import { applyQuality, ORDER, PRESETS } from './settings/quality.js';
import { createPerfOverlay } from './ui/perfOverlay.js';
import { enterLandscape } from './ui/orientation.js';
import { createGameplay } from './core/gameplay.js';
import { ICONS } from './ui/icons.js';

const $ = (id) => document.getElementById(id);
const settings = loadSettings();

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

// Ciclo de sobrevivência (necessidades, interação, mochila, sono)
const game = createGameplay({ $, world, scene, player, actions, camera });

// Opções (qualidade e desempenho) num menu pequeno
$('btn-opts').innerHTML = ICONS.gear;
$('btn-opts').addEventListener('click', () => { $('opts-panel').hidden = !$('opts-panel').hidden; });

// Qualidade
const qBtn = $('btn-quality');
function setQuality(name) {
  const q = applyQuality(name, { renderer, camera, scene });
  settings.quality = name; saveSettings(settings);
  qBtn.textContent = 'Qualidade: ' + q.label;
  perf?.reset();
}
qBtn.addEventListener('click', () => setQuality(ORDER[(ORDER.indexOf(settings.quality) + 1) % ORDER.length]));

// Desempenho
const perf = createPerfOverlay({
  panel: $('perf-panel'), text: $('perf-text'), copyBtn: $('btn-copy'),
  renderer, getQuality: () => PRESETS[settings.quality]?.label || settings.quality,
  getExtra: () => `setores visíveis ${sectorMgr.stats.visible}/${world.sectors.length} · colisores ${colliders.length} · local ${sectorMgr.current?.name || '-'}`,
});
perf.visible = settings.showPerf;
$('btn-perf').addEventListener('click', () => {
  perf.visible = !perf.visible; settings.showPerf = perf.visible; saveSettings(settings);
});

function resize() {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();
setQuality(PRESETS[settings.quality] ? settings.quality : 'medio');

// Início
let playing = false;
$('btn-start').addEventListener('click', async () => {
  $('start').hidden = true;
  playing = true;
  perf.reset();
  await enterLandscape();
  resize();
  if (sectorMgr.current) toast.show(sectorMgr.current.name);
});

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
  if (playing) game.update(dt, now);
  fpCam.update(dt, settings);
  const entered = sectorMgr.update(dt, player.pos, camera.far + 10);
  if (entered && playing) toast.show(entered.name);
  renderer.render(scene, camera);
  if (playing) perf.frame(dtMs, now);
}
requestAnimationFrame(frame);

// Ganchos de depuração (inspeção no console / testes automatizados)
window.SMU = { player, actions, renderer, settings, colliders, sectorMgr, perf, world, setQuality, game };
