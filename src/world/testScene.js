import * as THREE from 'three';
import { MATERIALS, createMaterials } from './textures.js';
import { boxGeometry, mergeGeometries } from './geometry.js';

// Cena de teste da etapa 2 (PROVISÓRIA): pátio ~40x40 m para validar movimento,
// colisão, degraus e desempenho. Não é a região da Lapa (etapa 3).
// Norte (-Z): escadaria de azulejo até um patamar. Sul (+Z): rua e fachadas.
// Leste: colunas de viaduto. Oeste: praça com banco, bebedouro e barraca.

export function buildTestScene(assetBase, onProgress) {
  const scene = new THREE.Scene();
  const sky = 0xbfc9cf;
  scene.background = new THREE.Color(sky);
  scene.fog = new THREE.Fog(sky, 25, 70);

  scene.add(new THREE.HemisphereLight(0xe8eef2, 0x5e544a, 2.2));
  const sun = new THREE.DirectionalLight(0xfff1dc, 1.8);
  sun.position.set(-12, 30, 18);
  scene.add(sun);

  const mats = createMaterials(assetBase, onProgress);
  const groups = {};   // material -> geometrias
  const colliders = [];

  // Caixa por coordenadas mínimas/máximas (metros).
  function box(mat, x0, y0, z0, x1, y1, z1, collide = true) {
    const w = x1 - x0, h = y1 - y0, d = z1 - z0;
    (groups[mat] ||= []).push(boxGeometry(w, h, d, MATERIALS[mat].tile, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2));
    if (collide) colliders.push({ minX: x0, minY: y0, minZ: z0, maxX: x1, maxY: y1, maxZ: z1 });
  }

  const S = 0.15; // altura da calçada (meio-fio)

  // Chão
  box('pavement', -20, 0, -19, 20, S, 4);          // praça/calçada norte
  box('asphalt', -20, -0.05, 4, 20, 0, 10);         // rua
  box('concrete', -20, 0, 10, 20, S, 13);           // calçada sul
  box('cobble', 6, S, -12, 12, S + 0.01, -2);       // trecho de paralelepípedo

  // Fachadas ao sul
  box('plasterY', -20, 0, 13, -10, 8, 19);
  box('brick', -10, 0, 13, -3, 6, 19);
  box('plasterB', -3, 0, 13, 6, 9, 19);
  box('plasterG', 6, 0, 13, 14, 7, 19);
  box('brick', 14, 0, 13, 20, 6.5, 19);

  // Limites
  box('plasterG', -21, 0, -19, -20, 4, 13);
  box('metal', 20, 0, -19, 21, 4, 13);
  box('brick', -20, 0, -20, 20, 6, -19);

  // Escadaria: 12 degraus de 17 cm x 32 cm até o patamar
  const RISE = 0.17, RUN = 0.32, N = 12, Z0 = -10;
  for (let i = 0; i < N; i++) {
    box('azulejo', -2, 0, Z0 - RUN * (i + 1), 2, S + RISE * (i + 1), Z0 - RUN * i);
  }
  const top = S + RISE * N, zTop = Z0 - RUN * N;
  box('plasterY', -7, 0, -19, 7, top, zTop);                    // patamar
  box('brick', -7, top, zTop, -2, top + 0.9, zTop + 0.2);        // parapeitos
  box('brick', 2, top, zTop, 7, top + 0.9, zTop + 0.2);
  box('brick', -7, top, -19, -6.8, top + 0.9, zTop);
  box('brick', 6.8, top, -19, 7, top + 0.9, zTop);

  // Viaduto a leste
  for (const z of [-16, -11, -6, -1]) {
    for (const x of [13.6, 17.6]) box('concreteS', x - 0.4, S, z - 0.4, x + 0.4, 7.5, z + 0.4);
  }
  box('concreteS', 12, 7.5, -19, 19.5, 8.6, 1, false);           // tabuleiro (fora de alcance)
  box('metal', 15, S, -9, 17.2, 2.5, -7);                        // barraco de zinco
  box('wood', 13.6, S, -3.4, 14.4, S + 0.8, -2.6);               // caixotes
  box('wood', 13.7, S + 0.8, -3.3, 14.3, S + 1.4, -2.7);

  // Praça a oeste
  box('concrete', -9, S, -4, -7, S + 0.45, -3.5);                // banco
  box('concrete', -12.2, S, -7.2, -11.8, S + 0.9, -6.8);         // bebedouro
  box('wood', -16, S, 0, -13, S + 0.95, 1.2);                    // barraca
  box('metal', -16.3, 2.3, -0.3, -12.7, 2.4, 1.5, false);
  for (const [x, z] of [[-16, 0], [-13.1, 0], [-16, 1.1], [-13.1, 1.1]]) box('wood', x, S, z, x + 0.1, 2.3, z + 0.1);

  // Postes
  for (const x of [-15, -5, 5]) box('concreteS', x - 0.08, S, 3.3, x + 0.08, 4.5, 3.46);

  for (const [mat, list] of Object.entries(groups)) {
    const mesh = new THREE.Mesh(mergeGeometries(list), mats[mat]);
    mesh.matrixAutoUpdate = false;
    scene.add(mesh);
  }

  return { scene, colliders, spawn: { x: 0, y: S, z: 0, yaw: 0 } };
}
