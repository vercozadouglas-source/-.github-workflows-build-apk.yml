import * as THREE from 'three';
import { ITEMS } from '../inventory/items.js';
import { pickupAvailable } from '../core/survival.js';
import { spotsOf } from './respawn.js';

// Itens no mundo: caixinhas coloridas PROVISÓRIAS.
// Desempenho: todas numa malha instanciada só (1 desenho por quadro, em vez de 1 por item).
// Item pego = instância com escala zero; reaparece quando o estado diz que está disponível.
const SIZE = { garrafa_vazia: [0.1, 0.3, 0.1], manga: [0.14, 0.12, 0.14], pao: [0.25, 0.1, 0.12],
  lata_feijao: [0.1, 0.13, 0.1], papelao: [0.7, 0.04, 0.5], pano: [0.35, 0.05, 0.3], curativo: [0.16, 0.05, 0.12],
  marmita: [0.2, 0.07, 0.15], pochete: [0.26, 0.09, 0.14] };

export function createPickupMeshes(scene, pickups) {
  // Região sem itens: nada a desenhar (sem cor por instância o shader ajustado abaixo não compila).
  if (!pickups.length) return { sync() {}, dispose() {} };
  // Brilho leve na cor do próprio item (como antes): emissive multiplicado pela cor da instância.
  const mat = new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x404040 });
  mat.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace('vec3 totalEmissiveRadiance = emissive;', 'vec3 totalEmissiveRadiance = emissive * vColor.rgb;');
  };
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mat, pickups.length);
  mesh.frustumCulled = false;   // poucos itens espalhados pela região: não compensa recortar
  const hidden = new THREE.Matrix4().makeScale(0, 0, 0), color = new THREE.Color();
  // 11.10: uma matriz por lugar possível de cada item (original + alternativos).
  const shown = pickups.map((p) => spotsOf(p).map(([x, y, z]) => {
    const [w, h, d] = SIZE[p.item] || [0.2, 0.2, 0.2];
    return new THREE.Matrix4().compose(
      new THREE.Vector3(x, y + h / 2, z),
      new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), (x * 7.3 + z * 3.1) % Math.PI),
      new THREE.Vector3(w, h, d));
  }));
  pickups.forEach((p, i) => mesh.setColorAt(i, color.set(ITEMS[p.item].color)));
  scene.add(mesh);
  const vis = [];
  return {
    dispose() { mesh.removeFromParent(); mesh.geometry.dispose(); mat.dispose(); mesh.dispose(); },
    sync(state) {
      let changed = false;
      pickups.forEach((p, i) => {
        const v = pickupAvailable(state, p.id) ? (state.world.lugar?.[p.id] ?? 0) : -1;   // -1 = escondido; senão, índice do lugar
        if (vis[i] === v) return;
        vis[i] = v; changed = true;
        mesh.setMatrixAt(i, v < 0 ? hidden : shown[i][v] || shown[i][0]);
      });
      if (changed) mesh.instanceMatrix.needsUpdate = true;
    },
  };
}
