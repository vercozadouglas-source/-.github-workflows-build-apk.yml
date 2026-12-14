import * as THREE from 'three';
import { createSectorBuilder } from './builder.js';
import { daylightAt, cityLightLevels } from './daylight.js';
import { createCityLights } from './cityLights.js';
import { sunDir } from './celestial.js';
import { createSky, updateSky, setCloudTime } from './sky.js';
import { cloudyLight } from './clouds.js';
import { createRain } from './rain.js';
import { createSkyLife } from './skyLife.js';
export { LAPA } from './regions/lapa.js';

// Monta UMA região (cena própria, colisores, setores, pontos de interesse). Só a região atual fica na memória:
// ao viajar, a anterior é desmontada com disposeRegion. Os materiais/texturas (mats) são criados uma vez e compartilhados.
export function buildRegion(def, mats) {
  const scene = new THREE.Scene();
  // Céu e luz mudam com a hora do jogo (etapa 11.1a): applyDaylight a cada quadro. Valores iniciais = fim de tarde.
  scene.background = new THREE.Color(0xc8c2b8);
  scene.fog = new THREE.Fog(0xc8c2b8, 25, 70);
  const hemi = new THREE.HemisphereLight(0xe6ebef, 0x5b5046, 2.1);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffe2bd, 1.9);
  sun.position.set(-30, 40, 20);
  scene.add(sun);
  const sky = createSky();                 // cúpula com Sol, Lua e estrelas (11.1b); segue a câmera (main.js)
  scene.add(sky);

  // Chão de segurança abaixo de tudo (evita "buracos" visuais)
  const base = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), new THREE.MeshLambertMaterial({ color: 0x3a3633 }));
  base.rotation.x = -Math.PI / 2; base.position.y = def.groundY ?? -0.06;   // regiões no alto (Santa Teresa) têm o chão bem abaixo
  scene.add(base);

  const sectors = [];
  const colliders = [];
  const lamps = [], covers = [];
  const allPois = [...def.pois];
  for (const s of def.sectors) {
    const b = createSectorBuilder(mats);
    s.build(b);
    const { group, colliders: col, pois, lights, covers: cv } = b.finish(s.id);
    lamps.push(...lights); covers.push(...cv);
    pois.forEach((p, i) => allPois.push({ id: `${s.id}-${p.type}-${i}`, sector: s.id, ...p }));
    scene.add(group);
    const box = new THREE.Box3().setFromObject(group);
    sectors.push({ id: s.id, name: s.name, area: s.area, group, bounds: box });
    for (const c of col) colliders.push(c);
  }
  return { id: def.id, name: def.name, def, scene, colliders, sectors, spawn: def.spawn, wake: def.wake || def.spawn,
    pois: allPois, pickups: def.pickups || [], npcs: def.npcs || [], mats, lights: { hemi, sun }, sky, city: addCity(scene, lamps), covers, rain: addRain(scene, covers, def.spawn), skyLife: addSkyLife(scene), lastLightMin: null };
}

/** Céu, neblina e luzes para a hora do jogo (minutos). Só recalcula quando o minuto muda (barato: algumas cores por quadro). */
export function applyDaylight(world, minutes, cover = 0, rain = 0) {
  const m = Math.floor(minutes);
  setCloudTime(world.sky, minutes);                     // nuvens andam a cada quadro (um uniforme)
  if (world.lastLightMin === m && world.lastCover === cover && world.lastRain === rain) return;
  world.lastLightMin = m; world.lastCover = cover; world.lastRain = rain; world.lastL = null;
  const L = cloudyLight(daylightAt(minutes), cover, rain), { hemi, sun } = world.lights;
  world.lastL = L;
  world.scene.background.setHex(L.sky);
  world.scene.fog.color.setHex(L.sky);
  hemi.color.setHex(L.hemiSky); hemi.groundColor.setHex(L.hemiGround); hemi.intensity = L.hemi;
  sun.color.setHex(L.sun); sun.intensity = L.sunI;
  sun.position.set(L.dir[0] * 50, L.dir[1] * 50, L.dir[2] * 50);
  updateSky(world.sky, L, sunDir(minutes), cover);
  // Luzes da cidade (11.1c): lâmpadas e janelas (materiais compartilhados entre regiões), halos e luz no chão
  const C = cityLightLevels(minutes), mats = world.mats;
  mats.bulb?.emissive.copy(BULB).multiplyScalar(C.lamps);
  mats.glassLit?.emissive.copy(WINDOW).multiplyScalar(C.windows * 0.85);
  world.city?.setLevel(C.lamps);
}

const BULB = new THREE.Color(0xffd9a0), WINDOW = new THREE.Color(0xffb85c);
function addCity(scene, lamps) {
  const c = createCityLights(lamps);
  if (c) scene.add(c.group);
  return c;
}

/** Libera da placa de vídeo as malhas da região (os materiais compartilhados ficam). */
export function disposeRegion(world) {
  world.city?.dispose();
  world.rain?.dispose();
  world.skyLife?.dispose();
  const shared = new Set(Object.values(world.mats));
  world.scene.traverse((o) => {
    o.geometry?.dispose();
    if (o.material && !shared.has(o.material)) o.material.dispose();
  });
  world.scene.clear();
}

// ---------- Chuva visível e chão molhado (11.2c) ----------
function addSkyLife(scene) {
  const s = createSkyLife();
  scene.add(s.group);
  return s;
}
function addRain(scene, covers, spawn) {
  const r = createRain();
  r.setCovers(covers, spawn || { x: 0, z: 0 });
  scene.add(r.mesh);
  return r;
}

/** precip = precipAt(...), wet = wetnessAt(...). Chamado uma vez por minuto de jogo (ou quando muda), depois de applyDaylight. */
export function applyWeatherFx(world, precip, wet) {
  const L = world.lastL;
  world.rain?.setPrecip(precip, L ? L.sky : 0xb0b8c0, L ? L.nightW > 0.5 : false);
  world.skyLife?.setLight(L ? L.sky : 0xb0b8c0, L ? L.nightW > 0.5 : false);
  applyWet(world.mats, wet);
}

// Molhado = mais escuro (os materiais são Lambert: sem reflexo nem brilho especular, de propósito — barato e sem reflexo de tela inteira).
// Chão escurece mais; paredes um pouco. Materiais compartilhados entre regiões: a cor seca fica guardada no próprio material.
const WET_GROUND = ['pavement', 'asphalt', 'concrete', 'concreteS', 'cobble'], WET_WALL = ['brick', 'plasterY', 'plasterB', 'plasterG', 'wood', 'metal'];
let lastWet = -1;
export function applyWet(mats, wet) {
  if (Math.abs(wet - lastWet) < 0.01 && !(wet === 0 && lastWet !== 0)) return;
  lastWet = wet;
  const tint = (names, k) => { for (const n of names) { const m = mats[n]; if (!m) continue;
    (m.userData.dry ||= m.color.clone()); m.color.copy(m.userData.dry).multiplyScalar(1 - k * wet); } };
  tint(WET_GROUND, 0.5); tint(WET_WALL, 0.2);   // fator em cor linear: na tela ~ -27% no chão e -10% nas paredes
}
