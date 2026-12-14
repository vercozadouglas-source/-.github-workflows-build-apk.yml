import * as THREE from 'three';
import { BODY_MAT, assemble } from './procedural.js';

// Rig de animal de rua (11.6): cachorro e gato, procedural como o corpo humano (1 SkinnedMesh, cor por vértice, material compartilhado,
// 1 desenho). Contrato igual ao dos outros rigs (object3d, height, setAnimation, update, setLOD, dispose). Posturas: idle, walk, sit, lie
// (juggle/sitSeat viram idle/sit). Frente = −z. Medidas em metros para o animal adulto de cada espécie.
// look: { rig: 'animal', species: 'cao' | 'gato', color, color2 (peito/patas/focinho), size (1 = padrão da espécie) }

const BONES = ['root', 'body', 'head', 'tail', 'legFL', 'legFR', 'legBL', 'legBR'];
const B = Object.fromEntries(BONES.map((n, i) => [n, i]));
const SPECIES = {
  cao: { body: [0.105, 0.115, 0.27], bodyY: 0.40, pivotY: 0.33, legX: 0.075, legZ: 0.17, legR: 0.034, head: [0.09, 0.085, 0.1], headY: 0.57, headZ: -0.31, snout: [0.045, 0.04, 0.075],
    ear: [0.026, 0.055, 0.03], earX: 0.062, tail: [0.02, 0.13], tailY: 0.47, stride: 0.55, wag: 0.5, height: 0.62 },
  gato: { body: [0.07, 0.078, 0.18], bodyY: 0.245, pivotY: 0.2, legX: 0.05, legZ: 0.11, legR: 0.024, head: [0.062, 0.058, 0.066], headY: 0.33, headZ: -0.2, snout: [0.026, 0.022, 0.034],
    ear: [0.02, 0.04, 0.012], earX: 0.04, tail: [0.014, 0.13], tailY: 0.3, stride: 0.34, wag: 0.12, height: 0.4 },
};
const ell = (rx, ry, rz, ws = 6, hs = 4) => new THREE.SphereGeometry(1, ws, hs).scale(rx, ry, rz);
const at = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z);

function buildAnimal(look) {
  const sp = SPECIES[look.species] || SPECIES.cao, k = look.size ?? 1;
  const c1 = look.color ?? 0xb88a50, c2 = look.color2 ?? c1, dark = 0x2a2220;
  const P = [], parts = P;
  const add = (geo, m, color, bone) => P.push({ geo, matrix: m, color, skin: [[bone, 1]] });
  const [bx, by, bz] = sp.body, S = (v) => v * k;
  add(ell(S(bx), S(by), S(bz), 7, 5), at(0, S(sp.bodyY), 0), c1, B.body);                                        // tronco
  add(ell(S(bx * 1.06), S(by * 1.05), S(bz * 0.5), 6, 4), at(0, S(sp.bodyY - 0.005), -S(bz * 0.5)), c2, B.body);  // peito
  const hz = S(sp.headZ), hy = S(sp.headY);
  add(ell(S(sp.head[0]), S(sp.head[1]), S(sp.head[2]), 7, 5), at(0, hy, hz), c1, B.head);                         // cabeça
  add(ell(S(sp.snout[0]), S(sp.snout[1]), S(sp.snout[2]), 6, 4), at(0, hy - S(sp.head[1] * 0.25), hz - S(sp.head[2] * 0.95)), c2, B.head);   // focinho
  add(ell(S(sp.snout[0] * 0.42), S(sp.snout[1] * 0.4), S(0.014), 4, 3), at(0, hy - S(sp.head[1] * 0.18), hz - S(sp.head[2] * 0.95 + sp.snout[2] * 0.95)), dark, B.head);   // nariz
  for (const s of [-1, 1]) {
    add(ell(S(sp.ear[0]), S(sp.ear[1]), S(sp.ear[2]), 5, 3), at(s * S(sp.earX), hy + S(sp.head[1] * 0.85), hz + S(sp.head[2] * 0.15)), look.species === 'gato' ? c1 : c2, B.head);   // orelhas
    add(ell(S(0.011), S(0.011), S(0.008), 4, 3), at(s * S(sp.head[0] * 0.5), hy + S(sp.head[1] * 0.15), hz - S(sp.head[2] * 0.9)), dark, B.head);   // olhos
  }
  const tl = sp.tail[1];
  parts.push({ geo: ell(S(sp.tail[0]), S(sp.tail[0]), S(tl), 5, 3), matrix: at(0, S(sp.tailY + tl * 0.45), S(bz + tl * 0.55)).multiply(new THREE.Matrix4().makeRotationX(-0.9)), color: c1, skin: [[B.tail, 1]] });
  const legs = [['legFL', -1, -1], ['legFR', 1, -1], ['legBL', -1, 1], ['legBR', 1, 1]];
  for (const [n, sx, sz] of legs) {
    const ph = S(sp.pivotY);
    parts.push({ geo: ell(S(sp.legR), ph / 2, S(sp.legR), 5, 3), matrix: at(sx * S(sp.legX), ph / 2, sz * S(sp.legZ)), color: (v) => (v.y < ph * 0.25 ? c2 : c1), skin: [[B[n], 1]] });
  }
  const geo = assemble(parts);
  const abs = { root: [0, 0, 0], body: [0, S(sp.bodyY), 0], head: [0, hy - S(sp.head[1] * 0.2), hz + S(sp.head[2] * 0.7)], tail: [0, S(sp.tailY), S(bz * 0.95)] };
  for (const [n, sx, sz] of legs) abs[n] = [sx * S(sp.legX), S(sp.pivotY), sz * S(sp.legZ)];
  const parent = { body: 'root', head: 'body', tail: 'body', legFL: 'body', legFR: 'body', legBL: 'body', legBR: 'body' };
  const bones = BONES.map((name) => { const b = new THREE.Bone(); b.name = name; return b; });
  for (const name of BONES) {
    const b = bones[B[name]], a = abs[name], p = parent[name] ? abs[parent[name]] : [0, 0, 0];
    b.position.set(a[0] - p[0], a[1] - p[1], a[2] - p[2]);
    if (parent[name]) bones[B[parent[name]]].add(b);
  }
  return { geo, bones, rest: bones.map((b) => b.position.clone()), sp, k };
}

// Pose-base por postura (rotação em x; + = ponta da perna/frente do corpo sobe ou vai para a frente)
const POSE = {
  idle: {},
  walk: {},
  sit: { body: [0.62, 0, 0], head: [-0.5, 0, 0], legFL: [-0.62, 0, 0], legFR: [-0.62, 0, 0], legBL: [1.5, 0, 0], legBR: [1.5, 0, 0], tail: [0.4, 0, 0] },
  lie: { head: [-0.15, 0, 0], legFL: [1.45, 0, 0.15], legFR: [1.45, 0, -0.15], legBL: [1.35, 0, 0.5], legBR: [1.35, 0, -0.5], tail: [0.3, 0, 0] },
};
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export function createAnimalRig(look, { phase = 0 } = {}) {
  const { geo, bones, rest, sp, k } = buildAnimal(look);
  const mesh = new THREE.SkinnedMesh(geo, BODY_MAT);
  mesh.frustumCulled = false;
  mesh.add(bones[B.root]); mesh.updateMatrixWorld(true); mesh.bind(new THREE.Skeleton(bones));
  const group = new THREE.Group(); group.add(mesh);
  const N = BONES.length, tgt = new Float32Array(N * 3), cur = new Float32Array(N * 3);
  let tgtBodyY = 0, curBodyY = 0, tgtG = 0, curG = 0, posture = null, want = 'idle', speed = 0, movedAcc = 0, wp = 0, lod = 0, lodAcc = 0, fresh = true;
  const set = (name, x, y = 0, z = 0) => { const i = B[name] * 3; tgt[i] += x; tgt[i + 1] += y; tgt[i + 2] += z; };

  // Quanto subir o grupo para os pés (ou a barriga) tocarem o chão em cada postura: pela malha já com os ossos
  function placement(p) {
    for (let i = 0; i < N; i++) { bones[i].rotation.set(0, 0, 0); bones[i].position.copy(rest[i]); }
    for (const [n, r] of Object.entries(POSE[p])) bones[B[n]].rotation.set(r[0], r[1], r[2]);
    if (p === 'lie') bones[B.body].position.y -= (sp.pivotY - 0.05) * k;
    if (p === 'sit') bones[B.body].position.y -= 0.12 * k;
    group.position.set(0, 0, 0); mesh.updateMatrixWorld(true); mesh.computeBoundingBox();
    return -mesh.boundingBox.min.y;
  }
  const PLACE = { idle: 0, walk: 0, sit: placement('sit'), lie: placement('lie') };
  const DROP = { idle: 0, walk: 0, sit: 0.12 * k, lie: (sp.pivotY - 0.05) * k };

  function build(p, t) {
    tgt.fill(0);
    for (const [n, r] of Object.entries(POSE[p])) set(n, r[0], r[1], r[2]);
    tgtBodyY = -DROP[p]; tgtG = PLACE[p];
    const br = Math.sin(t * 1.8 + phase);
    if (p === 'walk') {
      const A = clamp(0.35 + speed * 0.12, 0.35, 0.7), s = Math.sin(wp), c = Math.cos(wp);
      set('legFL', A * s); set('legBR', A * s); set('legFR', -A * s); set('legBL', -A * s);
      set('body', 0, 0, 0.02 * s); set('head', 0.04 * Math.sin(wp * 2), 0.05 * s); set('tail', 0.1 * c, sp.wag * 0.4 * s);
      tgtBodyY += 0.012 * k * Math.abs(c);
    } else if (p === 'sit') {
      set('head', 0.04 * br, Math.sin(t * 0.5 + phase) * 0.4); set('tail', 0, sp.wag * 0.5 * Math.sin(t * 2 + phase));
    } else if (p === 'lie') {
      set('body', 0.012 * br); set('head', 0, Math.sin(t * 0.25 + phase) * 0.15);
    } else {   // idle: respira, olha em volta, balança o rabo
      set('body', 0.012 * br); set('head', 0.03 * Math.sin(t * 0.7 + phase), Math.sin(t * 0.45 + phase) * 0.5);
      set('tail', 0, sp.wag * Math.sin(t * (look.species === 'gato' ? 0.9 : 3.2) + phase));
    }
  }
  function apply() {
    for (let i = 0; i < N; i++) { bones[i].rotation.set(cur[i * 3], cur[i * 3 + 1], cur[i * 3 + 2]); bones[i].position.copy(rest[i]); }
    bones[B.body].position.y += curBodyY;
    group.position.y = curG;
  }
  return {
    object3d: group, height: sp.height * k, skinned: mesh, bones,
    setAnimation(p, o = {}) { want = POSE[p] ? p : (p === 'sitSeat' ? 'sit' : 'idle'); speed = o.speed ?? speed; movedAcc += o.moved || 0; },
    setLOD(n) { lod = n; },
    update(dt, t) {
      let d = Math.min(dt, 0.1);
      if (lod > 0) { lodAcc += d; if (lodAcc < 1 / 15 && want === posture) return; d = lodAcc; lodAcc = 0; }
      wp += movedAcc / (sp.stride * k) * Math.PI; movedAcc = 0;
      posture = want; build(posture, t);
      const f = fresh ? 1 : 1 - Math.exp(-d * 9); fresh = false;   // suaviza a troca de postura
      for (let i = 0; i < N * 3; i++) cur[i] += (tgt[i] - cur[i]) * f;
      curBodyY += (tgtBodyY - curBodyY) * f; curG += (tgtG - curG) * f;
      apply();
    },
    get posture() { return posture; },
    dispose() { geo.dispose(); mesh.skeleton.dispose(); group.removeFromParent(); },
  };
}
