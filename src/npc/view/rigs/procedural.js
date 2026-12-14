import * as THREE from 'three';
import { GAIT, advancePhase, walkAmplitude, blendWeight } from '../gait.js';

// Rig procedural (11.9a, alternativa A): corpo arredondado feito em código, sem asset externo.
// Uma malha só com esqueleto (SkinnedMesh): 1 desenho por NPC, juntas contínuas (sem fresta no cotovelo/joelho)
// e os mesmos nomes de osso e de postura que um GLB futuro usaria (docs/ARQUITETURA_PERSONAGENS.md).
//
// Como é montado: partes arredondadas (torno = LatheGeometry, elipsoides) em pose "A" relaxada, em metros, pés na origem,
// frente para −z, lado direito do personagem em +x. Cada parte pertence a um osso; só os vértices perto de uma junta
// (cotovelo, joelho) misturam os dois ossos, com peso pela distância ao longo do membro. A roupa é cor por vértice.
// Medidas de referência para 1,72 m; tudo escala pela altura do look.
//
// Parâmetros do `look` (11.9b B1; todos opcionais, o padrão é o Seu Jorge de 11.9a, byte a byte):
//   cores: skin, top (jaqueta/blusa), extra (camiseta sob a jaqueta), legs, hair, hatColor, shoe, sleeveColor
//   body:  { shoulder, chest, waist, hip, depth }  multiplicadores do tronco (1 = padrão; depth = achatamento frente-trás, 0,64)
//   sleeve: 'longa' (padrão) | 'curta' | 'regata'      collar: false tira a gola da camiseta
//   apron: cor do avental (frente do tronco, com alças)    suspenders: cor dos suspensórios
//   hairStyle: 'curto' (padrão; feito para ficar sob o chapéu) | 'rente' (curto cobrindo o topo) | 'crespo' | 'preso' | 'nenhum'      beard, beardColor
//   hat: 'chapeu' | 'turbante' | 'capuz' | (qualquer outro = sem peça de cabeça)
//   bag: true/'rafia' (saco atrás do quadril, alça cruzada) | 'tiracolo' (bolsa menor, alça cruzada) | 'mochila' (nas costas)   bagColor, strapColor
//   movimento: juggle (malabares), stoop (rad: costas curvadas, cabeça compensa), stiffArm: 'R' (ombro direito machucado: mais baixo, braço balança menos)

export const BODY_MAT = new THREE.MeshLambertMaterial({ vertexColors: true });
const BALL_MAT = new THREE.MeshLambertMaterial();             // bolinhas dos malabares (cor por instância)
const BALL_COLORS = [0xd8443a, 0xf0c020, 0x3fae5a];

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
export function assemble(parts) {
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
  const sleeve = look.sleeve || 'longa', sleeveColor = look.sleeveColor ?? jacket;

  // Juntas (pose de descanso, modelo em metros)
  const J = {
    hips: S(0.92), spine: S(1.05), chest: S(1.2), neck: S(1.42), head: S(1.5),
    shoulderX: S(0.19), shoulderY: S(1.385), upperArm: S(0.28), foreArm: S(0.25),
    hipX: S(0.095), hipJointY: S(0.9), thigh: S(0.42), shin: S(0.4), ankleY: S(0.08),
  };
  const LV = look.detail === 'leve';   // 11.6: corpo leve para figurantes (≤ ~650 triângulos); o padrão não muda
  const lat = LV ? (pr, sg) => lathe(pr, Math.min(sg, 6)) : lathe;
  const ell = LV ? (rx, ry, rz, ws, hs) => ellipsoid(rx, ry, rz, Math.min(ws, 6), Math.min(hs, 3)) : ellipsoid;
  const ellH = LV ? (rx, ry, rz, ws, hs) => ellipsoid(rx, ry, rz, Math.min(ws, 6), Math.min(hs, 4)) : ellipsoid;   // cabelo: volume um pouco mais fiel
  const parts = [];
  const bd = look.body || {}, shoe = look.shoe ?? C.shoe;
  const hat = look.hat, hairStyle = look.hairStyle || 'curto';
  const bag = look.bag === true ? 'rafia' : look.bag;

  // Tronco (jaqueta aberta sobre camiseta; abaixo da cintura, calça). Os multiplicadores de `body` valem por faixa de altura
  // (quadril até 0,98 m, cintura 1,06, peito 1,16-1,28, ombro 1,36 em diante); com tudo em 1 o perfil é exatamente o do Jorge.
  const zone = (y) => (y <= 0.98 ? (bd.hip ?? 1) : y <= 1.06 ? (bd.hip ?? 1) + ((bd.waist ?? 1) - (bd.hip ?? 1)) * (y - 0.98) / 0.08
    : y <= 1.16 ? (bd.waist ?? 1) + ((bd.chest ?? 1) - (bd.waist ?? 1)) * (y - 1.06) / 0.1 : y <= 1.28 ? (bd.chest ?? 1)
    : y <= 1.36 ? (bd.chest ?? 1) + ((bd.shoulder ?? 1) - (bd.chest ?? 1)) * (y - 1.28) / 0.08 : (bd.shoulder ?? 1));
  const torsoProfile = [[0, 0.855], [0.12, 0.858], [0.152, 0.885], [0.155, 0.903], [0.155, 0.907], [0.152, 0.98], [0.145, 1.06], [0.155, 1.16], [0.172, 1.28], [0.17, 1.36], [0.13, 1.425], [0.07, 1.455], [0, 1.465]]
    .filter((_, i) => !LV || [0, 3, 5, 7, 8, 9, 12].includes(i))
    .map(([r, y]) => [S(r * (r === 0 ? 1 : zone(y))), S(y)]);
  const depth = bd.depth ?? 0.64;
  const rAt = (y) => {   // raio do tronco na altura y (interpolado no perfil)
    for (let i = 1; i < torsoProfile.length; i++) {
      const [r0, y0] = torsoProfile[i - 1], [r1, y1] = torsoProfile[i];
      if (y >= y0 && y <= y1) return r0 + (r1 - r0) * (y - y0) / (y1 - y0);
    }
    return 0;
  };
  const torsoSkin = (l) => (l.y < S(0.98) ? [[B.hips, 1]] : l.y < S(1.12) ? [[B.spine, 1]] : [[B.chest, 1]]);
  // Alça que acompanha a frente do tronco: de (x0,y0) a (x1,y1), colada na superfície
  const strapGeo = (x0, y0, x1, y1, w, n = 8) => {
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n, y = y0 + (y1 - y0) * t, x = x0 + (x1 - x0) * t;
      const r = rAt(y), zz = Math.sqrt(Math.max(0, r * r - x * x)) * depth + S(0.008);
      pts.push(new THREE.Vector3(x, y, -zz));
    }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), LV ? 4 : 7, w, 3, false);
  };
  parts.push({
    geo: lat(torsoProfile, 8), matrix: M().makeScale(1, 1, depth),
    color: (p) => (p.y < S(0.905) ? pants : jacket),
    skin: torsoSkin,
  });
  // Avental: só na frente do tronco (meia casca), com alças até os ombros
  if (look.apron != null) {
    const ap = [[0.96, 0.862], [0.995, 0.9], [0.99, 1.0], [0.99, 1.1], [1.0, 1.2], [0.99, 1.26]]
      .map(([m, y]) => [rAt(S(y)) * m + S(0.01), S(y)]);
    parts.push({ geo: new THREE.LatheGeometry(ap.filter((_, i) => !LV || [0, 3, 5].includes(i)).map(([r, y]) => new THREE.Vector2(r, y)), LV ? 4 : 7, Math.PI - 1.15, 2.3), matrix: M().makeScale(1, 1, depth), color: look.apron, skin: torsoSkin });
    for (const sx of [-1, 1]) parts.push({ geo: strapGeo(sx * S(0.075), S(1.26), sx * S(0.1), S(1.41), S(0.012), 5), color: look.apron, skin: (l) => (l.y > S(1.12) ? [[B.chest, 1]] : [[B.spine, 1]]) });
  }
  // Suspensórios
  if (look.suspenders != null) {
    for (const sx of [-1, 1]) parts.push({ geo: strapGeo(sx * S(0.085), S(1.42), sx * S(0.085), S(0.95), S(0.013), 8), color: look.suspenders, skin: (l) => (l.y > S(1.12) ? [[B.chest, 1]] : l.y > S(0.98) ? [[B.spine, 1]] : [[B.hips, 1]]) });
  }
  // Gola da camiseta aparecendo na jaqueta aberta
  if (look.collar !== false && !LV) parts.push({ geo: lat([[0, 1.385], [0.062, 1.386], [0.066, 1.405], [0.056, 1.44], [0, 1.442]].map(([r, y]) => [S(r), S(y)]), 6), color: shirt, skin: [[B.neck, 1]] });
  // Pescoço (no corpo leve a cabeça apoia direto no tronco)
  if (!LV) parts.push({ geo: lat([[0, 0], [S(0.05), S(0.005)], [S(0.048), S(0.1)], [0, S(0.105)]].map(([r, y]) => [r, y]), 6), matrix: at(0, S(1.4), 0), color: skin, skin: [[B.neck, 1]] });

  // Cabeça e rosto (frente = −z)
  const hy = S(1.585), hr = S(0.128);
  parts.push({ geo: (LV ? ellipsoid(hr * 0.93, hr * 1.02, hr, 7, 5) : ellipsoid(hr * 0.93, hr * 1.02, hr, 8, 7)), matrix: at(0, hy, 0), color: skin, skin: [[B.head, 1]] });
  const face = (geo, x, y, z, color) => parts.push({ geo, matrix: at(x, y, z), color, skin: [[B.head, 1]] });
  if (LV) {   // leve: olhos escuros e nariz (sem pupila, sobrancelha, orelha, boca)
    for (const s of [-1, 1]) face(ell(S(0.016), S(0.016), S(0.01), 4, 3), s * S(0.043), S(1.602), -S(0.118), C.pupil);
    face(ell(S(0.019), S(0.028), S(0.022), 4, 3), 0, S(1.578), -S(0.128), skin);
  } else for (const s of [-1, 1]) {
    face(ell(S(0.019), S(0.016), S(0.01), 6, 4), s * S(0.043), S(1.602), -S(0.114), C.eye);
    face(new THREE.CircleGeometry(S(0.0105), 6).rotateY(Math.PI), s * S(0.043), S(1.601), -S(0.1237), C.pupil);   // pupila: disco virado para a frente
    face(ell(S(0.03), S(0.008), S(0.01), 5, 3), s * S(0.045), S(1.637), -S(0.117), look.beard ? hair : C.pupil);   // sobrancelha
    face(ell(S(0.014), S(0.03), S(0.022), 5, 3), s * S(0.117), S(1.585), 0, skin);                              // orelha
  }
  if (!LV) face(ell(S(0.019), S(0.028), S(0.022), 6, 4), 0, S(1.578), -S(0.128), skin);                            // nariz
  const beard = look.beardColor ?? hair;
  if (look.beard) {
    face(ell(S(0.108), S(0.062), S(0.1), 6, 4), 0, S(1.51), -S(0.018), beard);                                  // barba curta
    if (!LV) { face(ell(S(0.036), S(0.01), S(0.012), 5, 3), 0, S(1.549), -S(0.12), beard); face(ell(S(0.024), S(0.006), S(0.008), 5, 3), 0, S(1.528), -S(0.118), C.mouth); }   // bigode e boca
  } else if (!LV) {
    face(ell(S(0.028), S(0.006), S(0.008), 5, 3), 0, S(1.53), -S(0.121), C.mouth);
  }
  // Cabelo (aparece na nuca e nas têmporas por baixo do chapéu)
  if (hairStyle === 'curto') face(ellH(hr * 0.98, hr * 0.78, hr * 0.98, 7, 4), 0, S(1.6), S(0.015), hair);
  else if (hairStyle === 'rente') face(ellH(hr * 1.0, hr * 0.84, hr * 1.0, 7, 4), 0, S(1.618), S(0.012), hair);   // curto cobrindo o topo (sem chapéu)
  else if (hairStyle === 'preso') {   // coque no alto da nuca
    face(ellH(hr * 0.98, hr * 0.78, hr * 0.98, 7, 4), 0, S(1.6), S(0.015), hair);
    face(ellH(S(0.055), S(0.05), S(0.055), 6, 4), 0, S(1.69), S(0.1), hair);
  } else if (hairStyle === 'crespo') {   // volume ao redor da cabeça, solto até a altura do ombro atrás
    face(ellH(hr * 1.22, hr * 1.02, hr * 1.2, 8, 5), 0, S(1.6), S(0.03), hair);
    face(ellH(hr * 1.05, hr * 0.8, hr * 0.7, 7, 4), 0, S(1.5), S(0.1), hair);
  }

  // Chapéu de aba mole (balde): copa + aba caída, um torno só
  if (look.hat === 'chapeu') {
    const hat = [[0, 1.775], [0.085, 1.77], [0.118, 1.745], [0.132, 1.675], [0.205, 1.64], [0.21, 1.632], [0.13, 1.655], [0.12, 1.66]]
      .filter((_, i) => !LV || [0, 2, 3, 4, 7].includes(i)).map(([r, y]) => [S(r), S(y)]);
    parts.push({ geo: lat(upward(hat), 8), matrix: M().makeScale(1, 1, 1.04), color: hatColor, skin: [[B.head, 1]] });
  }

  if (hat === 'turbante') {   // faixa de pano enrolada: calota larga com a borda mais grossa
    const tb = [[0, 1.79], [0.07, 1.785], [0.125, 1.752], [0.145, 1.69], [0.146, 1.63], [0.137, 1.597], [0.12, 1.585]].filter((_, i) => !LV || [0, 2, 4, 6].includes(i)).map(([r, y]) => [S(r), S(y)]);
    const top2 = look.hatColor2 ?? hatColor;   // segunda cor: a volta de cima do pano (retrato da Cida: azul e lilás)
    parts.push({ geo: lat(upward(tb), 8), matrix: M().makeScale(1, 1, 1.03), color: (p) => (p.y > S(1.72) ? top2 : hatColor), skin: [[B.head, 1]] });
    parts.push({ geo: ell(S(0.062), S(0.05), S(0.052), 5, 3), matrix: at(0, S(1.748), S(0.088)), color: top2, skin: [[B.head, 1]] });   // nó atrás
  } else if (hat === 'capuz') {   // capuz levantado: calota fechada em cima, laterais e nuca com a abertura do rosto na frente, gola nos ombros
    const hoodC = look.hoodColor ?? jacket, hc = at(0, hy + S(0.01), S(0.018)), hs = M().makeScale(hr * 1.17, hr * 1.24, hr * 1.2);
    const FRONT = Math.PI * 1.5, OPEN = 0.78;   // frente = −z na esfera do Three.js (phi = 3π/2)
    parts.push({ geo: new THREE.SphereGeometry(1, LV ? 6 : 10, LV ? 2 : 3, 0, Math.PI * 2, 0, 0.62), matrix: hc.clone().multiply(hs), color: hoodC, skin: [[B.head, 1]] });
    parts.push({ geo: new THREE.SphereGeometry(1, LV ? 6 : 8, LV ? 3 : 4, FRONT + OPEN, Math.PI * 2 - 2 * OPEN, 0.62, 1.38), matrix: hc.clone().multiply(hs), color: hoodC, skin: [[B.head, 1]] });
    const dr = [[0.13, 1.49], [0.175, 1.45], [0.2, 1.41]].map(([r, y]) => [S(r), S(y)]);
    parts.push({ geo: new THREE.LatheGeometry(dr.map(([r, y]) => new THREE.Vector2(r, y)), LV ? 5 : 8, Math.PI + 0.6, Math.PI * 2 - 1.2), matrix: M().makeScale(1, 1, 0.8), color: hoodC, skin: [[B.neck, 1]] });
  }

  // Braços (manga da jaqueta até o punho) e mãos
  for (const s of [-1, 1]) {
    const up = s < 0 ? B.upperArmL : B.upperArmR, fore = s < 0 ? B.foreArmL : B.foreArmR, hand = s < 0 ? B.handL : B.handR;
    const L = J.upperArm + J.foreArm;
    const prof = [[0, 0.02], [0.046, 0.012], [0.055, -0.025], [0.05, -0.15], [0.046, -0.28], [0.043, -0.45], [0.039, -0.525], [0, -0.535]]
      .filter((_, i) => !LV || (sleeve === 'curta' ? [0, 2, 3, 4, 7] : [0, 2, 4, 5, 7]).includes(i)).map(([r, y]) => [S(r), S(y)]);
    const tilt = M().makeRotationZ(s * ARM_TILT), place = at(s * J.shoulderX, J.shoulderY, 0).multiply(tilt);
    parts.push({
      geo: lat(upward(prof), 8), matrix: place,
      color: sleeve === 'longa' ? sleeveColor : sleeve === 'regata' ? skin : (p, l) => (l.y > -S(0.17) ? sleeveColor : skin),
      skin: (l) => blend2(up, fore, -l.y, J.upperArm, S(0.035)),
    });
    // mão: palma + polegar (pele), na ponta do antebraço
    const wrist = at(s * J.shoulderX, J.shoulderY, 0).multiply(tilt).multiply(at(0, -L, 0));
    parts.push({ geo: ell(S(0.034), S(0.07), S(0.044), 6, 4), matrix: wrist.clone().multiply(at(0, -S(0.06), 0)), color: skin, skin: [[hand, 1]] });
    if (!LV) parts.push({ geo: ell(S(0.014), S(0.032), S(0.016), 4, 3), matrix: wrist.clone().multiply(at(-s * S(0.018), -S(0.04), -S(0.03))), color: skin, skin: [[hand, 1]] });
  }

  // Pernas (calça) e sapatos
  for (const s of [-1, 1]) {
    const up = s < 0 ? B.upLegL : B.upLegR, low = s < 0 ? B.legL : B.legR, foot = s < 0 ? B.footL : B.footR;
    const prof = [[0, 0.05], [0.08, 0.03], [0.094, -0.04], [0.074, -0.25], [0.059, -0.43], [0.047, -0.7], [0.049, -0.8], [0, -0.83]]
      .filter((_, i) => !LV || [0, 2, 4, 6, 7].includes(i)).map(([r, y]) => [S(r), S(y)]);
    parts.push({ geo: lat(upward(prof), 8), matrix: at(s * J.hipX, J.hipJointY, 0), color: pants, skin: (l) => blend2(up, low, -l.y, J.thigh, S(0.04)) });
    parts.push({ geo: ell(S(0.052), S(0.042), S(0.118), 6, 4), matrix: at(s * J.hipX, S(0.042), -S(0.045)), color: shoe, skin: [[foot, 1]] });
  }

  // Bolsas. 'rafia' = saco atrás do quadril com alça cruzada (Jorge); 'tiracolo' = bolsa menor, alça cruzada; 'mochila' = nas costas.
  if (bag === 'rafia' || bag === 'tiracolo') {
    const big = bag === 'rafia';
    parts.push({ geo: strapGeo(S(0.1), S(1.41), -S(0.14), S(0.98), S(0.012)), color: look.strapColor ?? C.strap, skin: (l) => (l.y > S(1.12) ? [[B.chest, 1]] : [[B.spine, 1]]) });
    parts.push({ geo: big ? ell(S(0.06), S(0.13), S(0.1), 5, 4) : ell(S(0.05), S(0.07), S(0.09), 5, 4), matrix: big ? at(-S(0.16), S(0.9), S(0.13)) : at(-S(0.18), S(0.93), -S(0.02)), color: look.bagColor ?? C.bag, skin: [[B.hips, 1]] });
  } else if (bag === 'mochila') {
    parts.push({ geo: ell(S(0.12), S(0.17), S(0.075), 6, 4), matrix: at(0, S(1.2), S(0.17)), color: look.bagColor ?? C.bag, skin: [[B.chest, 1]] });
    for (const sx of [-1, 1]) parts.push({ geo: strapGeo(sx * S(0.09), S(1.41), sx * S(0.1), S(1.16), S(0.012), 5), color: look.strapColor ?? C.strap, skin: (l) => (l.y > S(1.12) ? [[B.chest, 1]] : [[B.spine, 1]]) });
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

// ---------- posturas e animação ----------
// Convenções (rotação em x): coxa/braço para a frente = +; joelho dobrando = − no osso da perna; tronco inclinando para a frente = −.
// POSES = postura-base (parada); a animação soma movimento por cima (respirar, olhar em volta, passo, gesto de conversa).
const POSES = {
  idle: { upperArmL: [0, 0, 0.07], upperArmR: [0, 0, -0.07], foreArmL: [0.12, 0, 0], foreArmR: [0.12, 0, 0] },
  walk: { upperArmL: [0, 0, 0.07], upperArmR: [0, 0, -0.07], spine: [-0.05, 0, 0] },
  sit: { upLegL: [1.95, 0, 0.08], legL: [-1.85, 0, 0], footL: [-0.1, 0, 0], upLegR: [1.95, 0, -0.08], legR: [-1.85, 0, 0], footR: [-0.1, 0, 0],
    spine: [-0.18, 0, 0], chest: [-0.08, 0, 0], head: [0.22, 0, 0],
    upperArmL: [0.75, 0, 0.12], foreArmL: [0.55, 0, 0], upperArmR: [0.75, 0, -0.12], foreArmR: [0.55, 0, 0] },
  lie: { upLegL: [0.15, 0, 0], legL: [-0.3, 0, 0], upLegR: [0.05, 0, 0], legR: [-0.1, 0, 0],
    upperArmL: [0.05, 0, 0.02], foreArmL: [0.25, 0, 0], upperArmR: [0.05, 0, -0.02], foreArmR: [0.15, 0, 0], head: [-0.15, 0, 0] },   // braços ao longo do corpo
};
// Malabares: antebraços para a frente na altura da cintura, mãos perto do centro, olhar para cima (as bolinhas)
// Sentado num banco (11.9b): coxa à frente num ângulo calculado por corpo e altura do assento (o pé tem de tocar o chão),
// canela na vertical, mãos sobre as coxas. O ângulo da coxa entra em sitSeatPose(a).
const sitSeatPose = (a) => ({ upLegL: [a, 0, 0.06], legL: [-a, 0, 0], footL: [0, 0, 0], upLegR: [a, 0, -0.06], legR: [-a, 0, 0], footR: [0, 0, 0],
  spine: [-0.06, 0, 0], chest: [-0.04, 0, 0], head: [0.1, 0, 0],
  upperArmL: [0.42, 0, 0.1], foreArmL: [0.8, 0, 0], upperArmR: [0.42, 0, -0.1], foreArmR: [0.8, 0, 0] });
POSES.sitSeat = sitSeatPose(Math.PI / 2);
POSES.juggle = { upperArmL: [0.4, 0, 0.2], upperArmR: [0.4, 0, -0.2], foreArmL: [1.15, 0, 0], foreArmR: [1.15, 0, 0], head: [-0.22, 0, 0], neck: [-0.08, 0, 0] };
const JUGGLE = { f: 0.75, h: 0.42 };   // ciclo de cada bolinha (por s) e altura do arremesso (m, para 1,72 m)

const N = BONES.length;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/**
 * CharacterRig (contrato em docs/ARQUITETURA_PERSONAGENS.md):
 * create(look, { phase }) → { object3d, height, setAnimation(posture, { talking, speed, moved, lookYaw }), update(dt, t), setLOD(n), dispose(), skinned }
 * `moved` = metros andados no quadro (o ciclo do passo avança por distância); `lookYaw` = para onde olhar (rad, relativo ao corpo) em conversa.
 */
export function createProceduralRig(look, { phase = 0 } = {}) {
  const { geo, bones, rest } = buildBody(look);
  const k = look.height / REF;
  const mesh = new THREE.SkinnedMesh(geo, BODY_MAT);
  mesh.frustumCulled = false;   // a esfera de contorno não acompanha a pose (deitado sumiria na borda da tela)
  mesh.add(bones[B.root]);
  mesh.updateMatrixWorld(true);
  mesh.bind(new THREE.Skeleton(bones));
  const group = new THREE.Group();
  group.add(mesh);

  // Onde assentar o corpo no chão em cada postura: pela forma real já dobrada (caixa da malha com os ossos aplicados).
  function placement(p, pose = POSES[p]) {
    for (let i = 0; i < N; i++) { bones[i].rotation.set(0, 0, 0); bones[i].position.copy(rest[i]); }
    for (const [name, r] of Object.entries(pose)) bones[B[name]].rotation.set(r[0], r[1], r[2]);
    group.rotation.set(0, 0, 0); group.position.set(0, 0, 0);
    mesh.updateMatrixWorld(true); mesh.computeBoundingBox();
    const bb = mesh.boundingBox;
    if (p === 'sit') return [0, -bb.min.y, 0];                                               // [rx, y, z]
    if (p === 'lie') return [Math.PI / 2, bb.max.z, -(bb.min.y + bb.max.y) / 2];              // de costas; a cabeça fica para +z da pose
    return [0, 0, 0];
  }
  const PLACE = { idle: [0, 0, 0], walk: [0, 0, 0], juggle: [0, 0, 0], sit: placement('sit'), lie: placement('lie'), sitSeat: [0, 0, 0] };
  const poses = { ...POSES };   // sitSeat é deste corpo (ângulo da coxa pela altura do assento)

  // Sentar em banco: apoio = nádega (junta do quadril menos a espessura da coxa); pé = vértices do pé (osso dominante).
  const si = geo.attributes.skinIndex, sw = geo.attributes.skinWeight, footV = [];
  for (let i = 0; i < si.count; i++) if (sw.getX(i) >= 0.5 && (si.getX(i) === B.footL || si.getX(i) === B.footR)) footV.push(i);
  const vtx = new THREE.Vector3(), SEAT_BACK = 0.1 * k, THIGH_R = 0.085 * k;
  /** Com a coxa no ângulo a (canela na vertical): altura da nádega acima da sola e acima da origem do corpo.
   *  Tudo no espaço local da malha (= do corpo): o Three.js devolve o vértice com esqueleto nesse espaço depois que a malha
   *  foi atualizada (como o renderizador faz a cada quadro); a junta do quadril é trazida para o mesmo espaço. */
  function seatDrop(a) {
    for (let i = 0; i < N; i++) { bones[i].rotation.set(0, 0, 0); bones[i].position.copy(rest[i]); }
    for (const [name, r] of Object.entries(sitSeatPose(a))) bones[B[name]].rotation.set(r[0], r[1], r[2]);
    group.rotation.set(0, 0, 0); group.position.set(0, 0, 0);
    group.updateWorldMatrix(true, false); mesh.updateMatrixWorld(true);
    const butt = mesh.worldToLocal(bones[B.upLegL].getWorldPosition(vtx)).y - THIGH_R;
    let foot = Infinity; for (const i of footV) foot = Math.min(foot, mesh.getVertexPosition(i, vtx).y);
    return { drop: butt - foot, contact: butt };
  }
  let seatFor = -1;
  /** Ajusta a pose de banco para um assento de altura h: ângulo da coxa por bisseção (pé no chão), nádega no assento. */
  function fitSeat(h) {
    const key = Math.round(h * 100);
    if (key === seatFor) return;
    seatFor = key;
    let lo = 1.0, hi = 2.05;                      // coxa descendo para o joelho … joelho um pouco acima do quadril
    for (let i = 0; i < 14; i++) { const m = (lo + hi) / 2; if (seatDrop(m).drop > h) lo = m; else hi = m; }
    const a = (lo + hi) / 2, r = seatDrop(a);
    poses.sitSeat = sitSeatPose(a);
    PLACE.sitSeat = [0, -r.contact, SEAT_BACK];   // recua um pouco no assento: a coxa sai pela borda sem entrar nela
    seatInfo = { angle: a, drop: r.drop };
    if (posture) applyPose();                     // volta a pose de agora (a medição mexeu nos ossos)
  }
  let seatInfo = null;

  // Estado da animação
  const tgt = new Float32Array(N * 3), cur = new Float32Array(N * 3), from = new Float32Array(N * 3);
  let tgtHipsY = 0, curHipsY = 0, fromHipsY = 0;
  const tgtG = [0, 0, 0], curG = [0, 0, 0], fromG = [0, 0, 0];
  let posture = null, want = 'idle', talking = false, speed = 0, movedAcc = 0, lookYaw = 0, wp = 0, transLeft = 0, lod = 0, lodAcc = 0;

  const stoop = look.stoop || 0, armR = look.stiffArm === 'R' ? 0.4 : 1;
  const set = (name, x, y = 0, z = 0) => { const i = B[name] * 3; tgt[i] += x; tgt[i + 1] += y; tgt[i + 2] += z; };

  function build(p, t) {
    tgt.fill(0); tgtHipsY = 0;
    for (const [name, r] of Object.entries(poses[p])) set(name, r[0], r[1], r[2]);
    const ph = phase, br = Math.sin(t * 1.6 + ph);               // respiração ~0,25 Hz
    if (p === 'walk') {
      const A = walkAmplitude(speed), a = A / 0.45, s = Math.sin(wp), c = Math.cos(wp);
      set('upLegL', A * s); set('upLegR', -A * s);
      set('legL', -(0.08 + 0.95 * A * Math.max(0, c))); set('legR', -(0.08 + 0.95 * A * Math.max(0, -c)));   // joelho dobra quando a perna vai à frente
      set('footL', -0.45 * A * s); set('footR', 0.45 * A * s);
      set('upperArmL', -0.8 * A * s); set('upperArmR', 0.8 * A * s * armR);
      set('foreArmL', 0.2 + 0.55 * A * Math.max(0, -s)); set('foreArmR', 0.2 + 0.55 * A * Math.max(0, s) * armR);
      set('hips', 0, -0.07 * a * s); set('chest', 0, 0.1 * a * s); set('spine', 0, 0, 0.02 * Math.sin(wp * 2) * a);
      set('head', 0.01 * Math.sin(wp * 2), -0.04 * a * s);
      tgtHipsY = -0.84 * k * 0.8 * (1 - Math.cos(A * Math.abs(s)));     // com as pernas abertas o quadril desce (pé no chão)
    } else if (p === 'sit' || p === 'sitSeat') {
      set('chest', 0.012 * br); set('head', 0, Math.sin(t * 0.3 + ph) * 0.15);
    } else if (p === 'lie') {
      set('chest', 0.015 * br); set('head', 0, 0.04 * Math.sin(t * 0.2 + ph));
    } else if (p === 'juggle') {   // mãos sobem e descem alternadas no ritmo dos arremessos; respira; sem olhar em volta
      const w = t * JUGGLE.f * Math.PI * 3 + ph;
      set('foreArmL', 0.16 * Math.sin(w)); set('foreArmR', -0.16 * Math.sin(w)); set('chest', 0.012 * br);
    } else {   // idle: respira, troca o peso de perna, olha em volta
      const w = Math.sin(t * 0.35 + ph * 1.3), look = Math.sin(t * 0.4 + ph) * 0.3 + Math.sin(t * 0.9 + ph * 2) * 0.08;
      set('chest', 0.012 * br); set('hips', 0, 0, 0.018 * w); set('spine', 0, 0, -0.012 * w);
      set('upLegL', 0, 0, -0.012 * w); set('upLegR', 0, 0, -0.012 * w);
      set('head', 0, look * 0.7); set('neck', 0, look * 0.3);
    }
    if (talking) {   // gesto de conversa: olha para onde a conversa está, acena a cabeça e gesticula com a mão direita
      const ly = clamp(lookYaw, -0.6, 0.6), g = 0.5 + 0.5 * Math.sin(t * 2.2 + ph), arm = p === 'lie' ? 0 : 1;
      set('head', 0.05 * Math.sin(t * 3.1 + ph), ly * 0.7); set('neck', 0, ly * 0.3);
      if (p === 'idle' || p === 'juggle') {
        set('upperArmR', (0.5 + 0.25 * g) * arm); set('foreArmR', (0.9 + 0.35 * Math.sin(t * 3.4 + 1)) * arm); set('handR', 0, 0, 0.2 * Math.sin(t * 5));
        set('upperArmL', 0.08 * Math.sin(t * 1.7));
      } else if (p === 'sit' || p === 'sitSeat') {
        set('upperArmR', 0.15 + 0.2 * g); set('foreArmR', 0.4 + 0.3 * Math.sin(t * 3.4 + 1)); set('handR', 0, 0, 0.2 * Math.sin(t * 5));
      }
    }
    if (stoop && p !== 'lie') { set('spine', -stoop * 0.6); set('chest', -stoop * 0.4); set('neck', stoop * 0.4); set('head', stoop * 0.5); }
    if (armR < 1 && p !== 'lie') { set('chest', 0, 0, -0.035); set('upperArmR', 0, 0, 0.03); }   // ombro direito mais baixo, braço junto do corpo
    const pl = PLACE[p]; tgtG[0] = pl[0]; tgtG[1] = pl[1]; tgtG[2] = pl[2];
  }

  function applyPose() {
    for (let i = 0; i < N; i++) {
      bones[i].rotation.set(cur[i * 3], cur[i * 3 + 1], cur[i * 3 + 2]);
      bones[i].position.copy(rest[i]);
    }
    bones[B.hips].position.y += curHipsY;
    group.rotation.set(curG[0], 0, 0); group.position.set(0, curG[1], curG[2]);
  }

  // Bolinhas dos malabares: 1 desenho só (InstancedMesh), só existem para quem tem a pose; seguem as mãos de verdade.
  let balls = null;
  const vL = new THREE.Vector3(), vR = new THREE.Vector3(), mtx = new THREE.Matrix4();
  if (look.juggle) {
    balls = new THREE.InstancedMesh(new THREE.SphereGeometry(0.036, 6, 4), BALL_MAT, 3);
    BALL_COLORS.forEach((c, i) => balls.setColorAt(i, new THREE.Color(c)));
    balls.frustumCulled = false; balls.visible = false;
    group.add(balls);
  }
  function placeBalls(t) {
    const on = posture === 'juggle' && transLeft === 0;
    balls.visible = on;
    if (!on) return;
    group.updateMatrixWorld(true);
    bones[B.handL].getWorldPosition(vL); group.worldToLocal(vL);
    bones[B.handR].getWorldPosition(vR); group.worldToLocal(vR);
    const H = JUGGLE.h * k, lift = 0.05 * k;
    for (let i = 0; i < 3; i++) {
      const u = (t * JUGGLE.f + i / 3 + phase) % 1, half = u < 0.5, sv = half ? u * 2 : u * 2 - 1;
      const a = half ? vR : vL, b = half ? vL : vR;   // vai de uma mão para a outra, em arco
      mtx.makeTranslation(a.x + (b.x - a.x) * sv, a.y + lift + H * 4 * sv * (1 - sv), a.z + (b.z - a.z) * sv - 0.04 * k);
      balls.setMatrixAt(i, mtx);
    }
    balls.instanceMatrix.needsUpdate = true;
  }

  return {
    object3d: group,
    height: look.height,
    skinned: mesh,
    bones,                    // só leitura, para testes
    setAnimation(p, o = {}) {
      talking = !!o.talking;
      want = POSES[p] ? p : 'idle';
      if (want === 'juggle' && talking) want = 'idle';   // para os malabares para conversar
      if (want === 'sit' && o.seat > 0) { fitSeat(o.seat); want = 'sitSeat'; }   // banco: coxa reta, pé no chão
      speed = o.speed ?? speed; lookYaw = o.lookYaw ?? 0;
      movedAcc += o.moved || 0;
    },
    setLOD(n) { lod = n; },
    update(dt, t) {
      let d = Math.min(dt, 0.1);
      if (lod > 0) { lodAcc += d; if (lodAcc < 1 / 15 && want === posture) return; d = lodAcc; lodAcc = 0; }   // longe: 15 Hz
      wp = advancePhase(wp, movedAcc, k); movedAcc = 0;
      if (want !== posture) {                  // troca de postura: guarda a pose de agora e mistura por GAIT.blend
        from.set(cur); fromHipsY = curHipsY; fromG[0] = curG[0]; fromG[1] = curG[1]; fromG[2] = curG[2];
        transLeft = posture === null ? 0 : GAIT.blend; posture = want;
      }
      build(posture, t);
      if (transLeft > 0) {
        transLeft = Math.max(0, transLeft - d);
        const w = blendWeight(transLeft);
        for (let i = 0; i < N * 3; i++) cur[i] = from[i] + (tgt[i] - from[i]) * w;
        curHipsY = fromHipsY + (tgtHipsY - fromHipsY) * w;
        for (let i = 0; i < 3; i++) curG[i] = fromG[i] + (tgtG[i] - fromG[i]) * w;
      } else { cur.set(tgt); curHipsY = tgtHipsY; for (let i = 0; i < 3; i++) curG[i] = tgtG[i]; }
      applyPose();
      if (balls) placeBalls(t);
    },
    balls,                    // só leitura, para testes
    get seat() { return seatInfo; },   // só leitura, para testes: ângulo da coxa e altura apoio→pé no último banco
    get posture() { return posture; },   // só leitura, para testes (inclui 'sitSeat')
    dispose() { geo.dispose(); mesh.skeleton.dispose(); if (balls) { balls.geometry.dispose(); balls.dispose(); } group.removeFromParent(); },
  };
}
