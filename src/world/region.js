import * as THREE from 'three';
import { createMaterials } from './textures.js';
import { createSectorBuilder } from './builder.js';
import escadaria from './sectors/escadaria.js';
import praca from './sectors/praca.js';
import ruaComercial from './sectors/ruaComercial.js';
import viaduto from './sectors/viaduto.js';
import beco from './sectors/beco.js';
import descanso from './sectors/descanso.js';

// Região inicial "Lapa" (~110 x 80 m). Cada setor monta o próprio grupo de malhas e colisores;
// novas regiões seguem o mesmo formato (lista de setores + ambiente + ponto inicial).
export const LAPA = {
  id: 'lapa',
  sectors: [praca, escadaria, ruaComercial, viaduto, beco, descanso],
  spawn: { x: 0, y: 0.15, z: 2, yaw: 0 },
  // Pontos de interesse (só dados nesta etapa; interação na etapa 4)
  pois: [
    { id: 'bebedouro-praca', type: 'agua', sector: 'praca', x: 8, z: -2 },
    { id: 'abrigo-zinco', type: 'abrigo', sector: 'viaduto', x: 46, z: -8 },
    { id: 'marquise', type: 'descanso', sector: 'descanso', x: -49, z: -24 },
    { id: 'banco-praca', type: 'assento', sector: 'praca', x: -8, z: -1.2 },
    { id: 'mirante', type: 'vista', sector: 'escadaria', x: 7.5, z: -18 },
  ],
};

export function buildRegion(def, assetBase, onProgress) {
  const scene = new THREE.Scene();
  const sky = 0xc8c2b8;                     // fim de tarde nublado (provisório; sem ciclo dia/noite)
  scene.background = new THREE.Color(sky);
  scene.fog = new THREE.Fog(sky, 25, 70);
  scene.add(new THREE.HemisphereLight(0xe6ebef, 0x5b5046, 2.1));
  const sun = new THREE.DirectionalLight(0xffe2bd, 1.9);
  sun.position.set(-30, 40, 20);
  scene.add(sun);

  const mats = createMaterials(assetBase, onProgress);

  // Chão de segurança abaixo de tudo (evita "buracos" visuais)
  const base = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), new THREE.MeshLambertMaterial({ color: 0x3a3633 }));
  base.rotation.x = -Math.PI / 2; base.position.y = -0.06;
  scene.add(base);

  const sectors = [];
  const colliders = [];
  for (const s of def.sectors) {
    const b = createSectorBuilder(mats);
    s.build(b);
    const { group, colliders: col } = b.finish(s.id);
    scene.add(group);
    const box = new THREE.Box3().setFromObject(group);
    sectors.push({ id: s.id, name: s.name, area: s.area, group, bounds: box });
    for (const c of col) colliders.push(c);
  }
  return { scene, colliders, sectors, spawn: def.spawn, pois: def.pois };
}
