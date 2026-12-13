import * as THREE from 'three';
import { ITEMS } from '../inventory/items.js';
import { pickupAvailable } from '../core/survival.js';

// Itens no mundo: caixinhas coloridas PROVISÓRIAS, uma malha por item (liga/desliga conforme o estado).
const SIZE = { garrafa_vazia: [0.1, 0.3, 0.1], manga: [0.14, 0.12, 0.14], pao: [0.25, 0.1, 0.12],
  lata_feijao: [0.1, 0.13, 0.1], papelao: [0.7, 0.04, 0.5], pano: [0.35, 0.05, 0.3], curativo: [0.16, 0.05, 0.12] };

export function createPickupMeshes(scene, pickups) {
  const geos = {}, mats = {};
  const meshes = pickups.map((p) => {
    const [w, h, d] = SIZE[p.item] || [0.2, 0.2, 0.2];
    geos[p.item] ||= new THREE.BoxGeometry(w, h, d);
    mats[p.item] ||= new THREE.MeshLambertMaterial({ color: ITEMS[p.item].color, emissive: ITEMS[p.item].color, emissiveIntensity: 0.25 });
    const m = new THREE.Mesh(geos[p.item], mats[p.item]);
    m.position.set(p.x, p.y + h / 2, p.z);
    m.rotation.y = (p.x * 7.3 + p.z * 3.1) % Math.PI;
    m.updateMatrix(); m.matrixAutoUpdate = false;
    scene.add(m);
    return m;
  });
  return {
    sync(state) { pickups.forEach((p, i) => { meshes[i].visible = pickupAvailable(state, p.id); }); },
  };
}
