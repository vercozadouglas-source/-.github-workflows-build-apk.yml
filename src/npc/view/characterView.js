import * as THREE from 'three';
import { animationState, phaseOf } from './animationState.js';
import { lookOf } from './looks.js';
import { createBoxesRig } from './rigs/boxes.js';
import { createProceduralRig } from './rigs/procedural.js';
import { createAnimalRig } from './rigs/animal.js';
import { FIG } from './figLimits.js';
import { GAIT, measureStep, smoothSpeed, effectivePosture, relativeYaw, seatHeight } from './gait.js';

// Diretor do desenho dos NPCs (11.9a). Um por região. Só LÊ a simulação (posição, direção, pose, escondido, perfil);
// a simulação nunca lê o desenho. Cada NPC tem um rig (corpo) escolhido por `look.rig`; trocar o corpo não mexe em
// agenda, falas, colisão nem save. O diretor cuida do que é comum: posição no chão, nome flutuante, estado de animação.
const RIGS = { boxes: createBoxesRig, procedural: createProceduralRig, animal: createAnimalRig };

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
    return { e, root, rig, label, look, fig: e.profile.kind === 'figurante' || e.profile.kind === 'animal', animal: e.profile.kind === 'animal', drawn: true, posture: 'idle', y: groundAt(e.s.x, e.s.z), px: null, pz: null, speed: 0, lod: 0 };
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
    /** O corpo de um NPC (só para testes). */
    rigOf(id) { return views.find((v) => v.e.id === id)?.rig; },
    /** Contagens para os testes (não é FPS): bonecos, malhas, triângulos, geometrias. */
    stats() {
      let meshes = 0, tris = 0; const geos = new Set();
      for (const v of views) v.root.traverse((o) => {
        if (!o.isMesh) return;
        meshes++; geos.add(o.geometry.uuid);
        tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3;
      });
      const figs = views.filter((v) => v.fig && !v.animal), ani = views.filter((v) => v.animal), on = (a) => a.filter((v) => v.drawn && !v.e.hidden).length;
      return { npcs: views.length, meshes, triangles: tris, geometries: geos.size, rigs: views.map((v) => v.look.rig),
        figurantes: { total: figs.length, drawn: on(figs) }, animais: { total: ani.length, drawn: on(ani) } };
    },
    update(dt, t, playerPos, talkingId = null) {
      // Figurantes (11.6 D7): só os `FIG.max` mais próximos dentro de `FIG.dist` são desenhados e animados; os outros seguem na simulação.
      let gente = null, bichos = null, allowed = null;
      for (const v of views) if (v.fig && !v.e.hidden) {
        v.d = Math.hypot(v.e.s.x - playerPos.x, v.e.s.z - playerPos.z);
        if (v.d < FIG.dist) (v.animal ? (bichos ||= []) : (gente ||= [])).push(v);
      }
      if (gente || bichos) {
        allowed = new Set();
        if (gente) { gente.sort((a, b) => a.d - b.d); for (const v of gente.slice(0, FIG.max)) allowed.add(v); }
        if (bichos) { bichos.sort((a, b) => a.d - b.d); for (const v of bichos.slice(0, FIG.animalMax)) allowed.add(v); }
      }
      for (const v of views) {
        const { e, root, label, rig } = v;
        v.drawn = !v.fig || (allowed?.has(v) ?? false);
        root.visible = !e.hidden && v.drawn;
        if (e.hidden || !v.drawn) { label.hidden = true; v.px = null; continue; }
        const gy = groundAt(e.s.x, e.s.z);
        v.y += (gy - v.y) * Math.min(1, dt * 12);
        if (Math.abs(gy - v.y) > 1) v.y = gy;
        root.position.set(e.s.x, v.y, e.s.z);
        root.rotation.y = e.s.yaw;
        // Passo medido pelo que a simulação realmente andou neste quadro (pausa e conversa = 0; pulo da simulação não conta)
        const step = v.px == null ? { moved: 0, speed: 0 } : measureStep(Math.hypot(e.s.x - v.px, e.s.z - v.pz), dt);
        v.px = e.s.x; v.pz = e.s.z;
        v.speed = smoothSpeed(v.speed, step.speed, dt);
        const st = animationState(e, talkingId);
        v.posture = effectivePosture(st.posture, v.speed);
        const dPlayer = Math.hypot(e.s.x - playerPos.x, e.s.z - playerPos.z);
        const lod = dPlayer < GAIT.lodNear ? 0 : 1;
        if (lod !== v.lod) { v.lod = lod; rig.setLOD(lod); }
        // Sentado num banco ou no chão: decidido pelo desenho, pelo desnível entre o chão sob o corpo e o chão dos pés (11.9b)
        if (v.posture === 'sit' && (v.seatKey !== `${e.s.x},${e.s.z},${e.s.yaw}`)) {
          v.seatKey = `${e.s.x},${e.s.z},${e.s.yaw}`;
          v.seat = seatHeight(gy, groundAt(e.s.x - Math.sin(e.s.yaw) * GAIT.seatAhead, e.s.z - Math.cos(e.s.yaw) * GAIT.seatAhead));
        }
        rig.setAnimation(v.posture, { talking: st.talking, speed: v.speed, moved: step.moved, seat: v.posture === 'sit' ? v.seat || 0 : 0,
          lookYaw: st.talking ? relativeYaw(e.s.yaw, Math.atan2(-(playerPos.x - e.s.x), -(playerPos.z - e.s.z))) : 0 });
        rig.update(dt, t);
        // Nome flutuante só de perto (animais não têm)
        if (dPlayer < 7 && !v.animal) {
          tmp.set(e.s.x, v.y + (v.posture === 'lie' ? 0.7 : rig.height + 0.35), e.s.z).project(camera);
          const vis = tmp.z < 1 && Math.abs(tmp.x) < 1.1 && Math.abs(tmp.y) < 1.1;
          label.hidden = !vis;
          if (vis) label.style.transform = `translate(-50%, -100%) translate(${(tmp.x + 1) / 2 * innerWidth}px, ${(1 - tmp.y) / 2 * innerHeight}px)`;
        } else label.hidden = true;
      }
    },
  };
}
