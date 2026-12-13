// Presets de qualidade: resolução interna e distância de renderização.
// Sombras e antialiasing ficam desligados em todos por enquanto.
// rain: gotas de chuva visíveis (11.2c; 0 no baixo: o clima continua, só não desenha).
// npcNear: "objetos ativos" — até que distância os NPCs andam de verdade (além disso, modo abstrato).
import { setNpcNear } from '../npc/npcs.js';
import { setCloudDetail } from '../world/sky.js';

export const PRESETS = {
  baixo: { label: 'baixo', pixelRatio: () => 0.75, far: 45, npcNear: 30, clouds: 2, rain: 0 },
  medio: { label: 'médio', pixelRatio: () => 1, far: 70, npcNear: 45, clouds: 3, rain: 1600 },
  alto:  { label: 'alto',  pixelRatio: () => Math.min(window.devicePixelRatio || 1, 2), far: 110, npcNear: 60, clouds: 3, rain: 2800 },
};
export const ORDER = ['baixo', 'medio', 'alto'];

/** Neblina acompanha a distância de renderização (também chamada ao trocar de região: cena nova). */
/** rain 0..1 (11.2b): na chuva a neblina começa mais perto e o fundo some um pouco antes, sem fechar a vista. */
export function applyFog(scene, name, rain = 0) {
  const q = PRESETS[name] || PRESETS.medio;
  if (scene.fog) { scene.fog.near = q.far * 0.35 * (1 - 0.5 * rain); scene.fog.far = q.far * (1 - 0.15 * rain); }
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
