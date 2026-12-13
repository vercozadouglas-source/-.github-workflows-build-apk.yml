import * as THREE from 'three';

// Materiais urbanos a partir de assets/textures (baixa resolução, não seamless).
// tile = tamanho em metros que uma repetição da textura cobre (largura, altura).
const ASPECT = 287 / 390;
const t = (h) => [h * ASPECT, h];

export const MATERIALS = {
  pavement: { file: 'portuguese_pavement_wave.jpg', tile: t(1.6), color: 0xd8d2c8 },
  asphalt:  { file: 'asphalt_gritty.jpg',           tile: t(3.0), color: 0x55524f },
  concrete: { file: 'concrete_cracked.jpg',         tile: t(2.4), color: 0xa8a39b },
  concreteS:{ file: 'concrete_stained.jpg',         tile: t(3.0), color: 0x8f8a83 },
  brick:    { file: 'brick_old_red.jpg',            tile: t(1.4), color: 0x9a4a34 },
  plasterY: { file: 'plaster_yellow_worn.jpg',      tile: t(3.0), color: 0xd9b45a },
  plasterB: { file: 'plaster_blue_worn.jpg',        tile: t(3.0), color: 0x6f90a8 },
  plasterG: { file: 'plaster_green_worn.jpg',       tile: t(3.0), color: 0x7f9a6e },
  azulejo:  { file: 'azulejo_blue_floral.jpg',      tile: t(0.7), color: 0x6b86b8 },
  metal:    { file: 'corrugated_metal_rust.jpg',    tile: t(2.0), color: 0x8a6a50 },
  wood:     { file: 'wood_weathered.jpg',           tile: t(1.0), color: 0x8b7358 },
  cobble:   { file: 'cobblestone_moss.jpg',         tile: t(1.6), color: 0x77786a },
};

// Cores lisas, sem textura (custo mínimo): janelas, toldos, folhagem etc. PROVISÓRIAS.
export const FLAT = {
  dark: 0x1e1b19, glass: 0x2c3a44, frame: 0xe6ddcc, white: 0xe9e6df,
  awningR: 0xa8322a, awningG: 0x2f6b45, awningY: 0xd9a21b, awningB: 0x2f5d8a,
  leaf: 0x46703a, leafD: 0x34562c, trunk: 0x5b4632, cardboard: 0xa98257,
  mattress: 0x5a6f8a, bin: 0x2f5a3a, iron: 0x2b2b2b, steel: 0x8d949a, cloth: 0x8a3f5a,
  // 11.1c: acendem à noite (emissive controlado por applyDaylight). glassLit = janela que pode acender (de dia igual a glass).
  bulb: 0x6a6458, glassLit: 0x2c3a44,
  // 11.4: preenchimento (sacos de lixo, caçamba, cartazes colados). PROVISÓRIAS.
  bag: 0x24282b, cacamba: 0xb8641f, posterA: 0xd6c9a6, posterB: 0xb0483c, posterC: 0x3f6f8c,
};

export function createMaterials(basePath, onProgress) {
  const loader = new THREE.TextureLoader();
  const out = {};
  for (const [k, c] of Object.entries(FLAT)) out[k] = new THREE.MeshLambertMaterial({ color: c });
  const keys = Object.keys(MATERIALS);
  let done = 0;
  for (const k of keys) {
    const def = MATERIALS[k];
    // Cor de reserva enquanto a textura carrega (ou se falhar).
    const mat = new THREE.MeshLambertMaterial({ color: def.color });
    loader.load(basePath + def.file, (tex) => {
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 2;
      mat.map = tex; mat.color.set(0xffffff); mat.needsUpdate = true;
      onProgress?.(++done, keys.length);
    }, undefined, () => onProgress?.(++done, keys.length, k));
    out[k] = mat;
  }
  return out;
}
