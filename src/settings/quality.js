// Presets de qualidade: resolução interna e distância de renderização.
// Sombras e antialiasing ficam desligados em todos por enquanto.
export const PRESETS = {
  baixo: { label: 'baixo', pixelRatio: () => 0.75, far: 45 },
  medio: { label: 'médio', pixelRatio: () => 1, far: 70 },
  alto:  { label: 'alto',  pixelRatio: () => Math.min(window.devicePixelRatio || 1, 2), far: 110 },
};
export const ORDER = ['baixo', 'medio', 'alto'];

export function applyQuality(name, { renderer, camera, scene }) {
  const q = PRESETS[name] || PRESETS.medio;
  renderer.setPixelRatio(q.pixelRatio());
  camera.far = q.far;
  camera.updateProjectionMatrix();
  if (scene.fog) { scene.fog.near = q.far * 0.35; scene.fog.far = q.far; }
  return q;
}
