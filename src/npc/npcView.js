import * as THREE from 'three';

// Bonecos PROVISÓRIOS de caixas, um por NPC, com poses simples e nome flutuante.
const mat = (c) => new THREE.MeshLambertMaterial({ color: c });

function box(w, h, d, m, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  mesh.position.set(x, y, z);
  return mesh;
}

function buildFigure(look) {
  const k = look.height / 1.7;
  const legLen = 0.82 * k, torsoH = 0.6 * k, headS = 0.22 * k;
  const M = { skin: mat(look.skin), top: mat(look.top), legs: mat(look.legs), extra: mat(look.extra), hair: mat(look.hair), shoe: mat(0x2b2420) };
  const body = new THREE.Group();

  const hips = new THREE.Group(); hips.position.y = legLen; body.add(hips);
  const legs = [-1, 1].map((s) => {
    const g = new THREE.Group(); g.position.x = 0.1 * s * k;
    g.add(box(0.15 * k, legLen, 0.17 * k, M.legs, 0, -legLen / 2, 0));
    g.add(box(0.16 * k, 0.08, 0.26 * k, M.shoe, 0, -legLen + 0.04, -0.04));
    hips.add(g); return g;
  });
  const torso = box(0.42 * k, torsoH, 0.24 * k, M.top, 0, torsoH / 2, 0);
  hips.add(torso);
  if (look.hat === 'turbante') hips.add(box(0.36 * k, torsoH * 0.85, 0.02, M.extra, 0, torsoH * 0.45, -0.13 * k)); // avental
  const shoulder = torsoH - 0.04;
  const arms = [-1, 1].map((s) => {
    const g = new THREE.Group(); g.position.set(0.27 * s * k, shoulder, 0);
    g.add(box(0.11 * k, 0.6 * k, 0.12 * k, M.top, 0, -0.28 * k, 0));
    g.add(box(0.09 * k, 0.1 * k, 0.1 * k, M.skin, 0, -0.62 * k, 0));
    hips.add(g); return g;
  });
  const head = new THREE.Group(); head.position.y = torsoH + 0.04 + headS / 2; hips.add(head);
  head.add(box(headS, headS * 1.1, headS, M.skin));
  if (look.hat === 'chapeu') {
    head.add(box(headS * 1.9, 0.03, headS * 1.9, M.hair, 0, headS * 0.55, 0));
    head.add(box(headS * 1.05, headS * 0.45, headS * 1.05, M.hair, 0, headS * 0.8, 0));
  } else if (look.hat === 'turbante') {
    head.add(box(headS * 1.15, headS * 0.55, headS * 1.15, M.hair, 0, headS * 0.62, 0));
  } else {
    head.add(box(headS * 1.25, headS * 0.7, headS * 1.2, M.hair, 0, headS * 0.45, 0.04));
  }
  // Bolinhas dos malabares (só aparecem nessa pose)
  const balls = [0xe74c3c, 0xf1c40f, 0x2ecc71].map((c) => { const b = box(0.07, 0.07, 0.07, mat(c)); b.visible = false; body.add(b); return b; });
  return { body, hips, legs, arms, head, balls, legLen, torsoH, height: look.height };
}

export function createNpcView(scene, sim, staticColliders, camera, labelsRoot) {
  const views = sim.list.map((e) => {
    const root = new THREE.Group();
    const fig = buildFigure(e.profile.look);
    root.add(fig.body);
    scene.add(root);
    const label = document.createElement('div');
    label.className = 'npc-name'; label.textContent = e.profile.name; label.hidden = true;
    labelsRoot.appendChild(label);
    return { e, root, fig, label, y: groundAt(e.s.x, e.s.z), phase: Math.random() * 6 };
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

  function pose(v, t) {
    const { fig, e } = v;
    const p = e.pose;
    fig.body.rotation.set(0, 0, 0); fig.body.position.set(0, 0, 0);
    fig.hips.position.y = fig.legLen;
    for (const l of fig.legs) l.rotation.set(0, 0, 0);
    for (const a of fig.arms) a.rotation.set(0, 0, 0);
    for (const b of fig.balls) b.visible = false;
    if (p === 'andando') {
      const s = Math.sin(t * 7 + v.phase) * 0.5;
      fig.legs[0].rotation.x = s; fig.legs[1].rotation.x = -s;
      fig.arms[0].rotation.x = -s * 0.8; fig.arms[1].rotation.x = s * 0.8;
    } else if (p === 'sentado') {
      fig.hips.position.y = 0.12;
      for (const l of fig.legs) l.rotation.x = Math.PI / 2;
      fig.arms[0].rotation.x = fig.arms[1].rotation.x = 0.5;
    } else if (p === 'deitado') {
      fig.body.rotation.x = -Math.PI / 2;
      fig.body.position.set(0, 0.12, fig.height / 2);
    } else if (p === 'malabares') {
      fig.arms[0].rotation.x = fig.arms[1].rotation.x = 1.1;
      fig.balls.forEach((b, i) => {
        const a = t * 5 + (i * Math.PI * 2) / 3;
        b.visible = true;
        b.position.set(Math.cos(a) * 0.22, fig.legLen + fig.torsoH + 0.35 + Math.abs(Math.sin(a)) * 0.35, -0.35);
      });
    } else {
      fig.arms[0].rotation.z = 0.05; fig.arms[1].rotation.z = -0.05;
      fig.head.rotation.y = Math.sin(t * 0.4 + v.phase) * 0.25;   // olha em volta
    }
    if (p !== 'em_pe') fig.head.rotation.y = 0;
  }

  const tmp = new THREE.Vector3();
  return {
    update(dt, t, playerPos) {
      for (const v of views) {
        const { e, root, label } = v;
        root.visible = !e.hidden;
        if (e.hidden) { label.hidden = true; continue; }
        const gy = groundAt(e.s.x, e.s.z);
        v.y += (gy - v.y) * Math.min(1, dt * 12);
        if (Math.abs(gy - v.y) > 1) v.y = gy;
        root.position.set(e.s.x, v.y, e.s.z);
        root.rotation.y = e.s.yaw;
        pose(v, t);
        // Nome flutuante só de perto
        const d = Math.hypot(e.s.x - playerPos.x, e.s.z - playerPos.z);
        if (d < 7) {
          tmp.set(e.s.x, v.y + (e.pose === 'deitado' ? 0.7 : e.profile.look.height + 0.35), e.s.z).project(camera);
          const vis = tmp.z < 1 && Math.abs(tmp.x) < 1.1 && Math.abs(tmp.y) < 1.1;
          label.hidden = !vis;
          if (vis) label.style.transform = `translate(-50%, -100%) translate(${(tmp.x + 1) / 2 * innerWidth}px, ${(1 - tmp.y) / 2 * innerHeight}px)`;
        } else label.hidden = true;
      }
    },
  };
}
