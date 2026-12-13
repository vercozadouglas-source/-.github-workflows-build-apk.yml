import * as THREE from 'three';
import { animationState, phaseOf } from './animationState.js';
import { lookOf } from './looks.js';
import { createBoxesRig } from './rigs/boxes.js';
import { createProceduralRig } from './rigs/procedural.js';

// Diretor do desenho dos NPCs (11.9a). Um por região. Só LÊ a simulação (posição, direção, pose, escondido, perfil);
// a simulação nunca lê o desenho. Cada NPC tem um rig (corpo) escolhido por `look.rig`; trocar o corpo não mexe em
// agenda, falas, colisão nem save. O diretor cuida do que é comum: posição no chão, nome flutuante, estado de animação.
const RIGS = { boxes: createBoxesRig, procedural: createProceduralRig };

export function createCharacterView(scene, sim, staticColliders, camera, labelsRoot) {
  const views = sim.list.map((e) => {
    const look = lookOf(e.profile);
    const rig = (RIGS[look.rig] || RIGS.boxes)(look, { phase: phaseOf(e.id) });
    const root = new THREE.Group();
    root.add(rig.object3d);
    scene.add(root);
    const label = document.createElement('div');
    label.className = 'npc-name'; label.textContent = e.profile.name; label.hidden = true;
    labelsRoot.appendChild(label);
    return { e, root, rig, label, look, posture: 'idle', y: groundAt(e.s.x, e.s.z) };
  });

  // Altura do chão sob o NPC (escadas, calçada, colchonete), pelos colisores estáticos.
  function groundAt(x, z) {
    let g = 0;
    for (const c of staticColliders) {
      if (c.maxY > 7.2 || x < c.minX || x > c.maxX || z < c.minZ || z > c.maxZ) continue;
      if (c.maxY > g) g = c.maxY;
    }
    return g;
  }

  const tmp = new THREE.Vector3();
  return {
    /** Ao sair da região: tira bonecos e nomes (geometrias liberadas; material compartilhado fica). */
    dispose() {
      for (const v of views) { v.rig.dispose(); v.root.removeFromParent(); v.label.remove(); }
      views.length = 0;
    },
    /** Contagens para os testes (não é FPS): bonecos, malhas, triângulos, geometrias. */
    stats() {
      let meshes = 0, tris = 0; const geos = new Set();
      for (const v of views) v.root.traverse((o) => {
        if (!o.isMesh) return;
        meshes++; geos.add(o.geometry.uuid);
        tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3;
      });
      return { npcs: views.length, meshes, triangles: tris, geometries: geos.size, rigs: views.map((v) => v.look.rig) };
    },
    update(dt, t, playerPos, talkingId = null) {
      for (const v of views) {
        const { e, root, label, rig } = v;
        root.visible = !e.hidden;
        if (e.hidden) { label.hidden = true; continue; }
        const gy = groundAt(e.s.x, e.s.z);
        v.y += (gy - v.y) * Math.min(1, dt * 12);
        if (Math.abs(gy - v.y) > 1) v.y = gy;
        root.position.set(e.s.x, v.y, e.s.z);
        root.rotation.y = e.s.yaw;
        const st = animationState(e, talkingId);
        v.posture = st.posture;
        rig.setAnimation(st.posture, { talking: st.talking });
        rig.update(dt, t);
        // Nome flutuante só de perto
        const d = Math.hypot(e.s.x - playerPos.x, e.s.z - playerPos.z);
        if (d < 7) {
          tmp.set(e.s.x, v.y + (st.posture === 'lie' ? 0.7 : rig.height + 0.35), e.s.z).project(camera);
          const vis = tmp.z < 1 && Math.abs(tmp.x) < 1.1 && Math.abs(tmp.y) < 1.1;
          label.hidden = !vis;
          if (vis) label.style.transform = `translate(-50%, -100%) translate(${(tmp.x + 1) / 2 * innerWidth}px, ${(1 - tmp.y) / 2 * innerHeight}px)`;
        } else label.hidden = true;
      }
    },
  };
}
