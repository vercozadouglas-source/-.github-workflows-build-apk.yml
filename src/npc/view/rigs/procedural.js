import * as THREE from 'three';

// Rig procedural (11.9a, alternativa A): corpo arredondado feito em código, sem asset externo.
// Uma malha só com esqueleto (SkinnedMesh): 1 desenho por NPC, juntas contínuas (sem fresta no cotovelo/joelho)
// e os mesmos nomes de osso e de postura que um GLB futuro usaria (docs/ARQUITETURA_PERSONAGENS.md).
//
// Como é montado: partes arredondadas (torno = LatheGeometry, elipsoides) em pose "A" relaxada, em metros, pés na origem,
// frente para −z, lado direito do personagem em +x. Cada parte pertence a um osso; só os vértices perto de uma junta
// (cotovelo, joelho) misturam os dois ossos, com peso pela distância ao longo do membro. A roupa é cor por vértice.
// Medidas de referência para 1,72 m; tudo escala pela altura do look.

export const BODY_MAT = new THREE.MeshLambertMaterial({ vertexColors: true });

/** Nomes dos ossos (o GLB futuro deve usar os mesmos, ou um mapa para eles). */
export const BONES = ['root', 'hips', 'spine', 'chest', 'neck', 'head',
  'upperArmL', 'foreArmL', 'handL', 'upperArmR', 'foreArmR', 'handR',
  'upLegL', 'legL', 'footL', 'upLegR', 'legR', 'footR'];
const B = Object.fromEntries(BONES.map((n, i) => [n, i]));

const REF = 1.72;
const ARM_TILT = 0.12;                       // pose A: braço 7° para fora
const C = { eye: 0xe8e2d6, pupil: 0x2a1e18, mouth: 0x4a2e24, shoe: 0x3a332c, strap: 0x5e4e3c, bag: 0xb9ad8f };

// ---------- montagem da geometria ----------

/** Junta partes numa geometria com cor e pesos. Cada parte: { geo, matrix, color(p)→hex, skin(local)→[[osso,peso],...] }. */
function assemble(parts) {
  const pos = [], nor = [], col = [], si = [], sw = [], idx = [];
  const v = new THREE.Vector3(), n = new THREE.Vector3(), c = new THREE.Color(), nm = new THREE.Matrix3();
  for (const p of parts) {
    const g = p.geo, P = g.attributes.position, N = g.attributes.normal, base = pos.length / 3;
    const m = p.matrix || new THREE.Matrix4();
    nm.getNormalMatrix(m);
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i);
      const local = v.clone();
      v.applyMatrix4(m);
      n.fromBufferAttribute(N, i).applyMatrix3(nm).normalize();
      pos.push(v.x, v.y, v.z); nor.push(n.x, n.y, n.z);
      c.setHex(typeof p.color === 'function' ? p.color(v, local) : p.color);
      col.push(c.r, c.g, c.b);
      const w = typeof p.skin === 'function' ? p.skin(local, v) : p.skin;
      for (let k = 0; k < 4; k++) { si.push(w[k] ? w[k][0] : 0); sw.push(w[k] ? w[k][1] : 0); }
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) idx.push(base + g.index.getX(i));
    else for (let i = 0; i < P.count; i++) idx.push(base + i);
    g.dispose();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4));
  geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
  geo.setIndex(idx);
  return geo;
}

const M = () => new THREE.Matrix4();
const at = (x, y, z) => M().makeTranslation(x, y, z);
const ellipsoid = (rx, ry, rz, ws = 8, hs = 6) => new THREE.SphereGeometry(1, ws, hs).scale(rx, ry, rz);
/** Torno: perfil [[raio, y], ...] de BAIXO para CIMA (senão a face fica do avesso); fecha nas pontas com raio 0. */
const lathe = (profile, seg = 10) => new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), seg);
const upward = (profile) => profile.slice().reverse();   // perfis escritos de cima para baixo
const smooth = (a, b, t) => { const x = Math.min(1, Math.max(0, (t - a) / (b - a))); return x * x * (3 - 2 * x); };
/** Peso entre dois ossos ao longo de um membro (d = distância da junta de cima, j = junta do meio, w = meia largura da mistura). */
const blend2 = (top, bottom, d, j, w) => { const t = smooth(j - w, j + w, d); return t <= 0 ? [[top, 1]] : t >= 1 ? [[bottom, 1]] : [[top, 1 - t], [bottom, t]]; };

function buildBody(look) {
  const k = look.height / REF;
  const S = (v) => v * k;
  const skin = look.skin, jacket = look.top, shirt = look.extra ?? look.top, pants = look.legs, hair = look.hair;
  const hatColor = look.hatColor ?? look.hair;

  // Juntas (pose de descanso, modelo em metros)
  const J = {
    hips: S(0.92), spine: S(1.05), chest: S(1.2), neck: S(1.42), head: S(1.5),
    shoulderX: S(0.19), shoulderY: S(1.385), upperArm: S(0.28), foreArm: S(0.25),
    hipX: S(0.095), hipJointY: S(0.9), thigh: S(0.42), shin: S(0.4), ankleY: S(0.08),
  };
  const parts = [];

  // Tronco (jaqueta aberta sobre camiseta; abaixo da cintura, calça)
  const torsoProfile = [[0, 0.855], [0.12, 0.858], [0.152, 0.885], [0.155, 0.903], [0.155, 0.907], [0.152, 0.98], [0.145, 1.06], [0.155, 1.16], [0.172, 1.28], [0.17, 1.36], [0.13, 1.425], [0.07, 1.455], [0, 1.465]]
    .map(([r, y]) => [S(r), S(y)]);
  const depth = 0.64;
  parts.push({
    geo: lathe(torsoProfile, 8), matrix: M().makeScale(1, 1, depth),
    color: (p) => (p.y < S(0.905) ? pants : jacket),
    skin: (l) => (l.y < S(0.98) ? [[B.hips, 1]] : l.y < S(1.12) ? [[B.spine, 1]] : [[B.chest, 1]]),
  });
  // Gola da camiseta aparecendo na jaqueta aberta
  parts.push({ geo: lathe([[0, 1.385], [0.062, 1.386], [0.066, 1.405], [0.056, 1.44], [0, 1.442]].map(([r, y]) => [S(r), S(y)]), 6), color: shirt, skin: [[B.neck, 1]] });
  // Pescoço
  parts.push({ geo: lathe([[0, 0], [S(0.05), S(0.005)], [S(0.048), S(0.1)], [0, S(0.105)]].map(([r, y]) => [r, y]), 6), matrix: at(0, S(1.4), 0), color: skin, skin: [[B.neck, 1]] });

  // Cabeça e rosto (frente = −z)
  const hy = S(1.585), hr = S(0.128);
  parts.push({ geo: ellipsoid(hr * 0.93, hr * 1.02, hr, 8, 7), matrix: at(0, hy, 0), color: skin, skin: [[B.head, 1]] });
  const face = (geo, x, y, z, color) => parts.push({ geo, matrix: at(x, y, z), color, skin: [[B.head, 1]] });
  for (const s of [-1, 1]) {
    face(ellipsoid(S(0.019), S(0.016), S(0.01), 6, 4), s * S(0.043), S(1.602), -S(0.114), C.eye);
    face(new THREE.CircleGeometry(S(0.0105), 6).rotateY(Math.PI), s * S(0.043), S(1.601), -S(0.1237), C.pupil);   // pupila: disco virado para a frente
    face(ellipsoid(S(0.03), S(0.008), S(0.01), 5, 3), s * S(0.045), S(1.637), -S(0.117), look.beard ? hair : C.pupil);   // sobrancelha
    face(ellipsoid(S(0.014), S(0.03), S(0.022), 5, 3), s * S(0.117), S(1.585), 0, skin);                              // orelha
  }
  face(ellipsoid(S(0.019), S(0.028), S(0.022), 6, 4), 0, S(1.578), -S(0.128), skin);                                   // nariz
  const beard = look.beardColor ?? hair;
  if (look.beard) {
    face(ellipsoid(S(0.108), S(0.062), S(0.1), 6, 4), 0, S(1.51), -S(0.018), beard);                                  // barba curta
    face(ellipsoid(S(0.036), S(0.01), S(0.012), 5, 3), 0, S(1.549), -S(0.12), beard);                                 // bigode
    face(ellipsoid(S(0.024), S(0.006), S(0.008), 5, 3), 0, S(1.528), -S(0.118), C.mouth);                              // boca
  } else {
    face(ellipsoid(S(0.028), S(0.006), S(0.008), 5, 3), 0, S(1.53), -S(0.121), C.mouth);
  }
  // Cabelo (aparece na nuca e nas têmporas por baixo do chapéu)
  face(ellipsoid(hr * 0.98, hr * 0.78, hr * 0.98, 7, 4), 0, S(1.6), S(0.015), hair);

  // Chapéu de aba mole (balde): copa + aba caída, um torno só
  if (look.hat === 'chapeu') {
    const hat = [[0, 1.775], [0.085, 1.77], [0.118, 1.745], [0.132, 1.675], [0.205, 1.64], [0.21, 1.632], [0.13, 1.655], [0.12, 1.66]]
      .map(([r, y]) => [S(r), S(y)]);
    parts.push({ geo: lathe(upward(hat), 8), matrix: M().makeScale(1, 1, 1.04), color: hatColor, skin: [[B.head, 1]] });
  }

  // Braços (manga da jaqueta até o punho) e mãos
  for (const s of [-1, 1]) {
    const up = s < 0 ? B.upperArmL : B.upperArmR, fore = s < 0 ? B.foreArmL : B.foreArmR, hand = s < 0 ? B.handL : B.handR;
    const L = J.upperArm + J.foreArm;
    const prof = [[0, 0.02], [0.046, 0.012], [0.055, -0.025], [0.05, -0.15], [0.046, -0.28], [0.043, -0.45], [0.039, -0.525], [0, -0.535]]
      .map(([r, y]) => [S(r), S(y)]);
    const tilt = M().makeRotationZ(s * ARM_TILT), place = at(s * J.shoulderX, J.shoulderY, 0).multiply(tilt);
    parts.push({
      geo: lathe(upward(prof), 8), matrix: place, color: jacket,
      skin: (l) => blend2(up, fore, -l.y, J.upperArm, S(0.035)),
    });
    // mão: palma + polegar (pele), na ponta do antebraço
    const wrist = at(s * J.shoulderX, J.shoulderY, 0).multiply(tilt).multiply(at(0, -L, 0));
    parts.push({ geo: ellipsoid(S(0.034), S(0.07), S(0.044), 6, 4), matrix: wrist.clone().multiply(at(0, -S(0.06), 0)), color: skin, skin: [[hand, 1]] });
    parts.push({ geo: ellipsoid(S(0.014), S(0.032), S(0.016), 4, 3), matrix: wrist.clone().multiply(at(-s * S(0.018), -S(0.04), -S(0.03))), color: skin, skin: [[hand, 1]] });
  }

  // Pernas (calça) e sapatos
  for (const s of [-1, 1]) {
    const up = s < 0 ? B.upLegL : B.upLegR, low = s < 0 ? B.legL : B.legR, foot = s < 0 ? B.footL : B.footR;
    const prof = [[0, 0.05], [0.08, 0.03], [0.094, -0.04], [0.074, -0.25], [0.059, -0.43], [0.047, -0.7], [0.049, -0.8], [0, -0.83]]
      .map(([r, y]) => [S(r), S(y)]);
    parts.push({ geo: lathe(upward(prof), 8), matrix: at(s * J.hipX, J.hipJointY, 0), color: pants, skin: (l) => blend2(up, low, -l.y, J.thigh, S(0.04)) });
    parts.push({ geo: ellipsoid(S(0.052), S(0.042), S(0.118), 6, 4), matrix: at(s * J.hipX, S(0.042), -S(0.045)), color: C.shoe, skin: [[foot, 1]] });
  }

  // Sacola de ráfia a tiracolo (alça do ombro direito ao quadril esquerdo, na frente e nas costas)
  if (look.bag) {
    const rAt = (y) => {   // raio do tronco na altura y (interpolado no perfil)
      for (let i = 1; i < torsoProfile.length; i++) {
        const [r0, y0] = torsoProfile[i - 1], [r1, y1] = torsoProfile[i];
        if (y >= y0 && y <= y1) return r0 + (r1 - r0) * (y - y0) / (y1 - y0);
      }
      return 0;
    };
    for (const side of [-1]) {           // só na frente (nas costas não aparece o bastante para pagar os triângulos)
      const pts = [];
      for (let i = 0; i <= 8; i++) {
        const t = i / 8, y = S(1.41) + (S(0.98) - S(1.41)) * t, x = S(0.1) + (-S(0.14) - S(0.1)) * t;
        const r = rAt(y), zz = Math.sqrt(Math.max(0, r * r - x * x)) * depth + S(0.008);
        pts.push(new THREE.Vector3(x, y, side * zz));
      }
      const tube = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 7, S(0.012), 3, false);
      parts.push({ geo: tube, color: C.strap, skin: (l) => (l.y > S(1.12) ? [[B.chest, 1]] : [[B.spine, 1]]) });
    }
    parts.push({ geo: ellipsoid(S(0.06), S(0.13), S(0.1), 5, 4), matrix: at(-S(0.16), S(0.9), S(0.13)), color: C.bag, skin: [[B.hips, 1]] });   // atrás do quadril esquerdo
  }

  const geo = assemble(parts);

  // Esqueleto na pose de descanso (posições absolutas → relativas ao pai)
  const abs = {
    root: [0, 0, 0], hips: [0, J.hips, 0], spine: [0, J.spine, 0], chest: [0, J.chest, 0], neck: [0, J.neck, 0], head: [0, J.head, 0],
    upLegL: [-J.hipX, J.hipJointY, 0], legL: [-J.hipX, J.hipJointY - J.thigh, 0], footL: [-J.hipX, J.ankleY, 0],
    upLegR: [J.hipX, J.hipJointY, 0], legR: [J.hipX, J.hipJointY - J.thigh, 0], footR: [J.hipX, J.ankleY, 0],
  };
  for (const s of [-1, 1]) {
    const n = s < 0 ? 'L' : 'R', sx = Math.sin(ARM_TILT), cy = Math.cos(ARM_TILT);
    abs['upperArm' + n] = [s * J.shoulderX, J.shoulderY, 0];
    abs['foreArm' + n] = [s * (J.shoulderX + sx * J.upperArm), J.shoulderY - cy * J.upperArm, 0];
    abs['hand' + n] = [s * (J.shoulderX + sx * (J.upperArm + J.foreArm)), J.shoulderY - cy * (J.upperArm + J.foreArm), 0];
  }
  const parent = { hips: 'root', spine: 'hips', chest: 'spine', neck: 'chest', head: 'neck',
    upperArmL: 'chest', foreArmL: 'upperArmL', handL: 'foreArmL', upperArmR: 'chest', foreArmR: 'upperArmR', handR: 'foreArmR',
    upLegL: 'hips', legL: 'upLegL', footL: 'legL', upLegR: 'hips', legR: 'upLegR', footR: 'legR' };
  const bones = BONES.map((name) => { const b = new THREE.Bone(); b.name = name; return b; });
  for (const name of BONES) {
    const b = bones[B[name]], a = abs[name], p = parent[name] ? abs[parent[name]] : [0, 0, 0];
    b.position.set(a[0] - p[0], a[1] - p[1], a[2] - p[2]);
    if (parent[name]) bones[B[parent[name]]].add(b);
  }
  return { geo, bones, rest: bones.map((b) => b.position.clone()) };
}

// ---------- posturas (P2: paradas; o movimento entra no P3) ----------
// Convenções (rotação em x): coxa/braço para a frente = +; joelho dobrando = − no osso da perna; tronco inclinando para a frente = −.
const POSES = {
  idle: { upperArmL: [0, 0, 0.07], upperArmR: [0, 0, -0.07], foreArmL: [0.12, 0, 0], foreArmR: [0.12, 0, 0] },
  walk: { upLegL: [0.42, 0, 0], legL: [-0.12, 0, 0], upLegR: [-0.32, 0, 0], legR: [-0.45, 0, 0], footR: [0.25, 0, 0],
    upperArmL: [-0.35, 0, 0.07], upperArmR: [0.35, 0, -0.07], foreArmL: [0.2, 0, 0], foreArmR: [0.35, 0, 0], spine: [-0.04, 0, 0] },
  sit: { upLegL: [1.95, 0, 0.08], legL: [-1.85, 0, 0], footL: [-0.1, 0, 0], upLegR: [1.95, 0, -0.08], legR: [-1.85, 0, 0], footR: [-0.1, 0, 0],
    spine: [-0.18, 0, 0], chest: [-0.08, 0, 0], head: [0.22, 0, 0],
    upperArmL: [0.75, 0, 0.12], foreArmL: [0.55, 0, 0], upperArmR: [0.75, 0, -0.12], foreArmR: [0.55, 0, 0] },
  lie: { upLegL: [0.15, 0, 0], legL: [-0.3, 0, 0], upLegR: [0.05, 0, 0], legR: [-0.1, 0, 0],
    upperArmL: [0.05, 0, 0.02], foreArmL: [0.25, 0, 0], upperArmR: [0.05, 0, -0.02], foreArmR: [0.15, 0, 0], head: [-0.15, 0, 0] },   // braços ao longo do corpo
};
POSES.juggle = POSES.idle;

/**
 * CharacterRig (contrato em docs/ARQUITETURA_PERSONAGENS.md):
 * create(look, { phase }) → { object3d, height, setAnimation(posture, { talking }), update(dt, t), setLOD(n), dispose(), skinned }
 */
export function createProceduralRig(look) {
  const { geo, bones, rest } = buildBody(look);
  const mesh = new THREE.SkinnedMesh(geo, BODY_MAT);
  mesh.frustumCulled = false;   // a esfera de contorno não acompanha a pose (deitado sumiria na borda da tela)
  mesh.add(bones[B.root]);
  mesh.updateMatrixWorld(true);
  mesh.bind(new THREE.Skeleton(bones));
  const group = new THREE.Group();
  group.add(mesh);
  let posture = null, want = 'idle';

  function apply(p) {
    for (let i = 0; i < bones.length; i++) { bones[i].rotation.set(0, 0, 0); bones[i].position.copy(rest[i]); }
    for (const [name, r] of Object.entries(POSES[p] || POSES.idle)) bones[B[name]].rotation.set(r[0], r[1], r[2]);
    group.rotation.set(0, 0, 0); group.position.set(0, 0, 0);
    mesh.updateMatrixWorld(true);
    if (p === 'sit' || p === 'lie') {
      // Assenta no chão pela forma real já dobrada (caixa da malha com os ossos aplicados).
      mesh.computeBoundingBox();
      const bb = mesh.boundingBox;
      if (p === 'sit') group.position.y = -bb.min.y;
      else {   // deitado de costas, cabeça para +z da pose (o diretor gira pela direção da agenda), centrado no lugar
        group.rotation.x = Math.PI / 2;
        group.position.set(0, bb.max.z, -(bb.min.y + bb.max.y) / 2);
      }
    }
  }

  return {
    object3d: group,
    height: look.height,
    skinned: mesh,
    setAnimation(p /*, { talking } */) { want = POSES[p] ? p : 'idle'; },
    setLOD() {},
    update() { if (want !== posture) { posture = want; apply(posture); } },
    dispose() { geo.dispose(); mesh.skeleton.dispose(); group.removeFromParent(); },
  };
}
