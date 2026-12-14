import * as THREE from 'three';
import { MATERIALS } from './textures.js';
import { boxGeometry, mergeGeometries } from './geometry.js';

// Monta um setor: caixas por coordenadas mínimas/máximas (metros), agrupadas por material
// e mescladas em uma malha por material (poucos draw calls). Colisores AABB separados.
export function createSectorBuilder(mats) {
  const groups = {};
  const colliders = [];
  const pois = [];
  const lights = [];   // postes (11.1c): halo e luz no chão desenhados juntos pela região
  const covers = [];   // áreas cobertas (11.2b): toldo, marquise, viaduto, ponto de ônibus. Chuva não pega embaixo.
  return {
    colliders,
    pois,
    lights,
    covers,
    /** Cobertura: retângulo no chão (x, z) e altura do teto. */
    cover(x0, z0, x1, z1, y) {
      if (x1 < x0) [x0, x1] = [x1, x0];
      if (z1 < z0) [z0, z1] = [z1, z0];
      covers.push({ x0, z0, x1, z1, y });
    },
    /** Lâmpada de poste: posição da lâmpada e altura do chão embaixo. */
    light(x, y, z, ground) { lights.push({ x, y, z, ground }); },
    /** Ponto interativo (banco, cama...) registrado junto com a geometria. */
    poi(type, x, y, z, extra = {}) { pois.push({ type, x, y, z, ...extra }); },
    box(mat, x0, y0, z0, x1, y1, z1, collide = true) {
      if (x1 < x0) [x0, x1] = [x1, x0];
      if (z1 < z0) [z0, z1] = [z1, z0];
      const tile = MATERIALS[mat]?.tile || [1, 1];
      (groups[mat] ||= []).push(boxGeometry(x1 - x0, y1 - y0, z1 - z0, tile, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2));
      if (collide) colliders.push({ minX: x0, minY: y0, minZ: z0, maxX: x1, maxY: y1, maxZ: z1 });
    },
    finish(name) {
      const group = new THREE.Group();
      group.name = name;
      for (const [mat, list] of Object.entries(groups)) {
        const mesh = new THREE.Mesh(mergeGeometries(list), mats[mat]);
        mesh.matrixAutoUpdate = false;
        group.add(mesh);
      }
      return { group, colliders, pois, lights, covers };
    },
  };
}
