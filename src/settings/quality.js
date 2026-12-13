// Presets de qualidade: resolução interna e distância de renderização.
// Sombras e antialiasing ficam desligados em todos por enquanto.
// npcNear: "objetos ativos" — até que distância os NPCs andam de verdade (além disso, modo abstrato).
import { setNpcNear } from '../npc/npcs.js';
import { setCloudDetail } from '../world/sky.js';

export const PRESETS = {
  baixo: { label: 'baixo', pixelRatio: () => 0.75, far: 45, npcNear: 30, clouds: 2 },
  medio: { label: 'médio', pixelRatio: () => 1, far: 70, npcNear: 45, clouds: 3 },
  alto:  { label: 'alto',  pixelRatio: () => Math.min(window.devicePixelRatio || 1, 2), far: 110, npcNear: 60, clouds: 3 },
};
export const ORDER = ['baixo', 'medio', 'alto'];

/** Neblina acompanha a distância de renderização (também chamada ao trocar de região: cena nova). */
export function applyFog(scene, name) {
  const q = PRESETS[name] || PRESETS.medio;
  if (scene.fog) { scene.fog.near = q.far * 0.35; scene.fog.far = q.far; }
}

export function applyQuality(name, { renderer, camera, scene }) {
  const q = PRESETS[name] || PRESETS.medio;
  renderer.setPixelRatio(q.pixelRatio());
  camera.far = q.far;
  camera.updateProjectionMatrix();
  applyFog(scene, name);
  setNpcNear(q.npcNear);
  setCloudDetail(q.clouds);
  return q;
}
