import * as THREE from 'three';
import { createSectorBuilder } from './builder.js';
import { daylightAt, cityLightLevels } from './daylight.js';
import { createCityLights } from './cityLights.js';
import { sunDir } from './celestial.js';
import { createSky, updateSky, setCloudTime } from './sky.js';
import { cloudyLight } from './clouds.js';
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
    pois: allPois, pickups: def.pickups || [], npcs: def.npcs || [], mats, lights: { hemi, sun }, sky, city: addCity(scene, lamps), covers, lastLightMin: null };
}

/** Céu, neblina e luzes para a hora do jogo (minutos). Só recalcula quando o minuto muda (barato: algumas cores por quadro). */
export function applyDaylight(world, minutes, cover = 0, rain = 0) {
  const m = Math.floor(minutes);
  setCloudTime(world.sky, minutes);                     // nuvens andam a cada quadro (um uniforme)
  if (world.lastLightMin === m && world.lastCover === cover && world.lastRain === rain) return;
  world.lastLightMin = m; world.lastCover = cover; world.lastRain = rain;
  const L = cloudyLight(daylightAt(minutes), cover, rain), { hemi, sun } = world.lights;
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
  const shared = new Set(Object.values(world.mats));
  world.scene.traverse((o) => {
    o.geometry?.dispose();
    if (o.material && !shared.has(o.material)) o.material.dispose();
  });
  world.scene.clear();
}
