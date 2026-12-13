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
  // Pontos de interesse fixos (os bancos se registram sozinhos ao serem construídos)
  pois: [
    { id: 'bebedouro-praca', type: 'agua', sector: 'praca', x: 8, y: 0.15, z: -2 },
    { id: 'abrigo-zinco', type: 'abrigo', sector: 'viaduto', x: 46.4, y: 0.15, z: -8 },
    { id: 'marquise-2', type: 'descanso', sector: 'descanso', x: -46.5, y: 0.15, z: -24.2 },
    { id: 'mirante-leste', type: 'vista', sector: 'escadaria', x: 7.5, y: 6.97, z: -15 },
    { id: 'mirante-oeste', type: 'vista', sector: 'escadaria', x: -7.5, y: 6.97, z: -15 },
  ],
  // Itens coletáveis (PROVISÓRIOS: caixinhas coloridas). respawnH = horas de jogo até reaparecer.
  pickups: [
    { id: 'manga-1', item: 'manga', x: -5.5, y: 0.15, z: -4.2, respawnH: 8 },
    { id: 'manga-2', item: 'manga', x: -10.5, y: 0.15, z: -6.4, respawnH: 8 },
    { id: 'manga-3', item: 'manga', x: -7.2, y: 0.15, z: -2.5, respawnH: 10 },
    { id: 'garrafa-1', item: 'garrafa_vazia', x: -37.2, y: 0.15, z: 18.9, respawnH: 6 },
    { id: 'garrafa-2', item: 'garrafa_vazia', x: 42.3, y: 0.15, z: -21, respawnH: 6 },
    { id: 'pao-1', item: 'pao', x: -47, y: 0.63, z: -17, respawnH: 12 },
    { id: 'feijao-1', item: 'lata_feijao', x: -43.5, y: 0.85, z: -24.4, respawnH: 16 },
    { id: 'papelao-1', item: 'papelao', x: 20.5, y: 0.15, z: 20.3, respawnH: 4 },
    { id: 'papelao-2', item: 'papelao', x: -30.5, y: 0.15, z: 20.3, respawnH: 4 },
    { id: 'papelao-3', item: 'papelao', x: 41.5, y: 0.15, z: -19.5, respawnH: 4 },
    { id: 'pano-1', item: 'pano', x: -38.6, y: 0.85, z: -0.8, respawnH: 12 },
    // Só aparece quando o evento da marmita acontece (src/events/events.js).
    { id: 'marmita-1', item: 'marmita', x: -8, y: 0.63, z: -1.2, respawnH: 100000 },
    { id: 'curativo-1', item: 'curativo', x: 22, y: 0.63, z: 0.6, respawnH: 24 },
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
  const allPois = [...def.pois];
  for (const s of def.sectors) {
    const b = createSectorBuilder(mats);
    s.build(b);
    const { group, colliders: col, pois } = b.finish(s.id);
    pois.forEach((p, i) => allPois.push({ id: `${s.id}-${p.type}-${i}`, sector: s.id, ...p }));
    scene.add(group);
    const box = new THREE.Box3().setFromObject(group);
    sectors.push({ id: s.id, name: s.name, area: s.area, group, bounds: box });
    for (const c of col) colliders.push(c);
  }
  return { scene, colliders, sectors, spawn: def.spawn, pois: allPois, pickups: def.pickups, mats };
}
