import * as THREE from 'three';
import { createSkyLifeSchedule } from './skyLifeRules.js';

// Vida no céu (etapa 11.3): pássaros e aviões. Só visual (fora do save e das regras). Desempenho (Android):
// - Pássaros: UMA malha instanciada (até 12 aves, 5 triângulos cada); bando inteiro anda e bate asa no shader
//   (por quadro: 1 número). Um bando por vez. Dois jeitos: passagem (bando cruzando, asa rápida) e urubus (2-4 planando em círculo, alto).
// - Avião: uma malha pequena (asas, fuselagem e leme planos, ~40 triângulos) + 3 luzes (pontos). De dia só a silhueta clara; à noite só as luzes (vermelha, verde e o pisca branco).
// - Nada visível = nada desenhado. Sem textura, sem luz, sem transparência.
// - Ficam além da distância de desenho (avião a ~500 m): a profundidade é presa logo antes do fundo, então prédios na frente ainda tampam
//   e o céu (desenhado depois, na profundidade máxima) não pinta por cima.

const MAX_BIRDS = 12;
const CLAMP = 'gl_Position.z = min(gl_Position.z, gl_Position.w * 0.99999);';

// Ave: corpo + 2 asas (2 triângulos cada), apontando para +z. x = envergadura (±0,5), usada para a batida de asa.
const BIRD = [
  0, 0, 0.28, -0.06, 0, -0.18, 0.06, 0, -0.18,                 // corpo
  0, 0, 0.1, 0, 0, -0.1, -0.5, 0, -0.02, -0.5, 0, -0.02, 0, 0, -0.1, -0.22, 0, -0.12,   // asa esquerda
  0, 0, 0.1, 0.5, 0, -0.02, 0, 0, -0.1, 0.5, 0, -0.02, 0.22, 0, -0.12, 0, 0, -0.1,      // asa direita
];

const birdVS = /* glsl */`
  attribute vec3 aOff;
  attribute float aPhase;
  uniform float uT, uMode, uSpan, uFlap, uFlapAmp, uRadius, uAng, uScale;
  uniform vec3 uStart, uVel;
  void main() {
    vec3 center = uStart + uVel * uT;
    vec3 local = position * uSpan * uScale;
    float tip = abs(position.x) / 0.5;
    // passagem: batida contínua; urubu: quase sempre planando, uma batida de vez em quando
    float beat = uMode < 0.5 ? sin(uT * uFlap + aPhase * 6.283) : sin(uT * uFlap + aPhase * 6.283) * step(0.93, sin(uT * 0.37 + aPhase * 11.0));
    local.y += beat * uFlapAmp * tip * uSpan * uScale;
    vec3 p; vec2 h;
    if (uMode < 0.5) {
      p = center + aOff + vec3(0.0, sin(uT * 1.3 + aPhase * 9.0) * 0.5, 0.0);
      h = normalize(uVel.xz);
    } else {
      float a = uT * uAng + aPhase * 6.283;
      float r = uRadius * (0.65 + 0.35 * aOff.x);
      p = center + vec3(cos(a) * r, aOff.y, sin(a) * r);
      h = normalize(vec2(-sin(a), cos(a)) * sign(uAng));
      local.y += local.x * 0.35 * sign(uAng);          // inclinado na curva
    }
    float c = h.y, s = h.x;
    vec3 w = p + vec3(local.x * c + local.z * s, local.y, -local.x * s + local.z * c);
    gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
    ${CLAMP}
  }`;
const flatFS = /* glsl */`
  uniform vec3 uColor;
  void main() { gl_FragColor = vec4(uColor, 1.0); }`;

// Avião visto de baixo (metros): fuselagem, asas, empenagem. Plano; a malha toda é movida pela CPU (um objeto).
const PLANE = [
  -1.6, 0, 18, 1.6, 0, 18, 1.6, 0, -17, -1.6, 0, 18, 1.6, 0, -17, -1.6, 0, -17,       // fuselagem
  -1.5, 0, 3, -17, 0, -4, -17, 0, -6.5, -1.5, 0, 3, -17, 0, -6.5, -1.5, 0, -5,          // asa esquerda
  1.5, 0, 3, 17, 0, -6.5, 17, 0, -4, 1.5, 0, 3, 1.5, 0, -5, 17, 0, -6.5,                // asa direita
  -1, 0, -12, -7, 0, -16.5, -1, 0, -16,  1, 0, -12, 1, 0, -16, 7, 0, -16.5,             // empenagem
  0, -1.8, 17, 0, 1.8, 17, 0, 1.8, -17, 0, -1.8, 17, 0, 1.8, -17, 0, -1.8, -17,       // fuselagem de lado (volume visto de longe)
  0, 1.5, -11, 0, 7, -17, 0, 1.5, -17,                                                  // leme
];
const planeVS = /* glsl */`
  void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); ${CLAMP} }`;
const lightVS = /* glsl */`
  attribute vec3 aColor;
  attribute float aBlink;
  uniform float uT, uPx;
  varying vec3 vColor;
  varying float vOn;
  void main() {
    vColor = aColor;
    float strobe = step(0.9, fract(uT * 0.9 + aBlink * 0.37));          // pisca curto
    vOn = mix(1.0, strobe, step(0.5, aBlink));
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    ${CLAMP}
    gl_PointSize = uPx;
  }`;
const lightFS = /* glsl */`
  varying vec3 vColor;
  varying float vOn;
  void main() {
    if (vOn < 0.5) discard;
    vec2 d = gl_PointCoord - 0.5;
    if (dot(d, d) > 0.25) discard;
    gl_FragColor = vec4(vColor, 1.0);
  }`;

export function createSkyLife({ rng = Math.random } = {}) {
  const group = new THREE.Group();
  group.name = 'vida-no-ceu';

  // ---------- Pássaros ----------
  const bg = new THREE.InstancedBufferGeometry();
  bg.setAttribute('position', new THREE.Float32BufferAttribute(BIRD, 3));
  const off = new Float32Array(MAX_BIRDS * 3), ph = new Float32Array(MAX_BIRDS);
  bg.setAttribute('aOff', new THREE.InstancedBufferAttribute(off, 3));
  bg.setAttribute('aPhase', new THREE.InstancedBufferAttribute(ph, 1));
  bg.instanceCount = 0;
  const bm = new THREE.ShaderMaterial({
    vertexShader: birdVS, fragmentShader: flatFS, side: THREE.DoubleSide,
    uniforms: {
      uT: { value: 0 }, uMode: { value: 0 }, uSpan: { value: 0.9 }, uFlap: { value: 14 }, uFlapAmp: { value: 0.5 }, uRadius: { value: 15 },
      uAng: { value: 0.3 }, uScale: { value: 1 }, uStart: { value: new THREE.Vector3() }, uVel: { value: new THREE.Vector3() },
      uColor: { value: new THREE.Color(0x26262a) },
    },
  });
  const birds = new THREE.Mesh(bg, bm);
  birds.frustumCulled = false; birds.visible = false; birds.name = 'passaros';
  group.add(birds);
  let flock = null;   // { kind, t, dur }

  // ---------- Avião ----------
  const pm = new THREE.ShaderMaterial({ vertexShader: planeVS, fragmentShader: flatFS, side: THREE.DoubleSide, uniforms: { uColor: { value: new THREE.Color(0xb9bcc0) } } });
  const plane = new THREE.Mesh(planeGeo(), pm);
  plane.frustumCulled = false; plane.name = 'aviao';
  const lg = new THREE.BufferGeometry();
  lg.setAttribute('position', new THREE.Float32BufferAttribute([-17, 0, -5.5, 17, 0, -5.5, 0, -1, 2], 3));
  lg.setAttribute('aColor', new THREE.Float32BufferAttribute([1, 0.15, 0.1, 0.2, 1, 0.3, 1, 1, 1], 3));
  lg.setAttribute('aBlink', new THREE.Float32BufferAttribute([0, 0, 1], 1));
  const lm = new THREE.ShaderMaterial({ vertexShader: lightVS, fragmentShader: lightFS, uniforms: { uT: { value: 0 }, uPx: { value: 3 } } });
  const lights = new THREE.Points(lg, lm);
  lights.frustumCulled = false;
  const jet = new THREE.Group(); jet.add(plane, lights); jet.visible = false;
  group.add(jet);
  let flight = null;  // { t, dur, start, vel }

  const sched = createSkyLifeSchedule(rng);
  const tmp = new THREE.Vector3();

  function spawn(kind, cam) {
    const a = rng() * Math.PI * 2, dir = new THREE.Vector3(Math.cos(a), 0, Math.sin(a)), side = new THREE.Vector3(-dir.z, 0, dir.x);
    const u = bm.uniforms;
    if (kind === 'passagem') {
      const n = 5 + Math.floor(rng() * 5), speed = 8 + rng() * 3, half = 75;
      for (let i = 0; i < n; i++) {
        // bando solto em V/nuvem: atrás e dos lados do primeiro
        const back = i * (1.2 + rng()), lat = (i % 2 ? 1 : -1) * Math.ceil(i / 2) * (1 + rng() * 0.8);
        off.set([dir.x * -back + side.x * lat, (rng() - 0.5) * 1.5, dir.z * -back + side.z * lat], i * 3); ph[i] = rng();
      }
      u.uStart.value.copy(cam).addScaledVector(dir, -half).addScaledVector(side, (rng() - 0.5) * 40).setY(cam.y + 16 + rng() * 14);
      u.uVel.value.copy(dir).multiplyScalar(speed);
      u.uMode.value = 0; u.uSpan.value = 0.7; u.uFlap.value = 15 + rng() * 5; u.uFlapAmp.value = 0.55;
      bg.instanceCount = n; flock = { kind, t: 0, dur: (half * 2) / speed };
    } else if (kind === 'urubus') {
      const n = 2 + Math.floor(rng() * 3), drift = 2 + rng() * 1.5;
      for (let i = 0; i < n; i++) { off.set([rng(), (rng() - 0.5) * 8, 0], i * 3); ph[i] = rng(); }
      u.uStart.value.copy(cam).addScaledVector(dir, -70).addScaledVector(side, (rng() - 0.5) * 60).setY(cam.y + 50 + rng() * 25);
      u.uVel.value.copy(dir).multiplyScalar(drift);
      u.uMode.value = 1; u.uSpan.value = 1.7; u.uFlap.value = 9; u.uFlapAmp.value = 0.35; u.uRadius.value = 12 + rng() * 10;
      u.uAng.value = (rng() < 0.5 ? -1 : 1) * (0.25 + rng() * 0.15);
      bg.instanceCount = n; flock = { kind, t: 0, dur: 140 / drift };
    } else if (kind === 'aviao') {
      const dist = 300 + rng() * 300, half = 1300, speed = 60 + rng() * 15;
      const start = tmp.copy(cam).addScaledVector(side, dist).addScaledVector(dir, -half).setY(cam.y + 300 + rng() * 120).clone();
      flight = { t: 0, dur: (half * 2) / speed, start, vel: dir.clone().multiplyScalar(speed) };
      jet.rotation.y = Math.atan2(dir.x, dir.z);
    }
    bg.attributes.aOff.needsUpdate = true; bg.attributes.aPhase.needsUpdate = true;
  }

  const ramp = (t, dur, k = 3) => Math.min(1, t / k, (dur - t) / k);

  return {
    group,
    spawn,
    /** Para testes/inspeção: o que está no céu agora. */
    get active() { return { passaros: flock ? flock.kind : null, aves: flock ? bg.instanceCount : 0, aviao: !!flight }; },
    /**
     * Por quadro. dt real (s), posição da câmera, ctx = { hour, rain, cover, night, skyHex } (o ctx muda uma vez por minuto de jogo).
     * paused: jogo pausado não sorteia aparições novas (o que já está no céu termina de passar).
     */
    update(dt, cam, ctx, paused = false) {
      if (!paused) for (const k of sched.tick(dt, ctx, (k) => (k === 'aviao' ? !!flight : !!flock))) spawn(k, cam);
      if (flock) {
        flock.t += dt;
        if (flock.t >= flock.dur) { flock = null; birds.visible = false; }
        else {
          birds.visible = true;
          bm.uniforms.uT.value = flock.t;
          bm.uniforms.uScale.value = Math.max(0, ramp(flock.t, flock.dur));   // surgem e somem aos poucos, longe
        }
      }
      if (flight) {
        flight.t += dt;
        if (flight.t >= flight.dur) { flight = null; jet.visible = false; }
        else {
          jet.visible = true;
          jet.position.copy(flight.start).addScaledVector(flight.vel, flight.t);
          plane.visible = !ctx.night;                   // de dia só a silhueta; à noite só as luzes
          lights.visible = !!ctx.night;
          lm.uniforms.uT.value = flight.t;
        }
      }
    },
    /** Cores pela luz do céu (uma vez por minuto de jogo). */
    setLight(skyHex, night) {
      bm.uniforms.uColor.value.setHex(0x232327).lerp(new THREE.Color(skyHex), night ? 0.15 : 0.3);
      pm.uniforms.uColor.value.setHex(0xdfe2e6).lerp(new THREE.Color(skyHex), 0.2);
    },
    /** Tira tudo do céu agora (testes, troca de região). */
    clear() { flock = null; flight = null; birds.visible = false; jet.visible = false; },
    setPixelScale(px) { lm.uniforms.uPx.value = Math.max(2, Math.round(3 * px)); },
    dispose() { bg.dispose(); bm.dispose(); plane.geometry.dispose(); pm.dispose(); lg.dispose(); lm.dispose(); },
  };
}

function planeGeo() {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(PLANE, 3));
  return g;
}
