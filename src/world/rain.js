import * as THREE from 'three';

// Chuva e garoa visíveis (etapa 11.2c). Desempenho (Android):
// - UMA malha de segmentos de linha (LineSegments) numa caixa em volta da câmera; todo o movimento é feito no shader
//   (nenhum dado muda por quadro, só 3 uniformes). Quantidade pela qualidade (drawRange), desligada no baixo.
// - Sem textura, sem luz; transparência simples num único desenho.
// - Gotas não caem debaixo das coberturas (toldo, viaduto, marquise): o shader esconde as que estão embaixo de um teto.
// Garoa x chuva: garoa = poucas gotas curtas, lentas e quase transparentes (névoa fina); chuva = riscos longos, rápidos, inclinados pelo vento.

const BOX = [24, 14, 24];        // m: caixa em volta da câmera
export const MAX_DROPS = 2800;
const MAX_COVERS = 32;

const STYLE = {
  garoa: { share: 0.55, len: 0.14, speed: 2.6, alpha: 0.5, wind: 0.25, night: 0.85 },
  chuva: { share: 1.0, len: 0.6, speed: 10, alpha: 0.5, wind: 1.1, night: 0.6 },
};

const vertexShader = /* glsl */`
  attribute float aEnd;            // 0 = ponta de cima, 1 = ponta de baixo do risco
  uniform float uTime, uLen, uSpeed, uWind;
  uniform vec3 uCam, uBox;
  uniform vec4 uCovers[${MAX_COVERS}];   // x0, z0, x1, z1
  uniform float uCoverY[${MAX_COVERS}];
  uniform int uNCovers;
  varying float vFade;
  #include <fog_pars_vertex>
  void main() {
    vec3 fall = vec3(uWind * uTime, -uSpeed * uTime, uWind * 0.4 * uTime);
    vec3 p = mod(position + fall - uCam + uBox * 0.5, uBox) - uBox * 0.5 + uCam;   // gota fica parada no mundo enquanto a câmera anda
    vec3 dir = normalize(vec3(uWind, -uSpeed, uWind * 0.4));
    p += dir * uLen * aEnd;
    float hide = 0.0;
    for (int i = 0; i < ${MAX_COVERS}; i++) {
      if (i >= uNCovers) break;
      vec4 c = uCovers[i];
      if (p.x > c.x && p.x < c.z && p.z > c.y && p.z < c.w && p.y < uCoverY[i]) hide = 1.0;
    }
    vec4 mvPosition = viewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    float dist = length(p - uCam);
    vFade = (1.0 - hide) * (1.0 - smoothstep(BOX_FADE, BOX_R, dist)) * mix(1.0, 0.35, aEnd);
    #include <fog_vertex>
  }`.replace('BOX_FADE', (BOX[0] * 0.25).toFixed(1)).replace('BOX_R', (BOX[0] * 0.5).toFixed(1));

const fragmentShader = /* glsl */`
  uniform vec3 uColor;
  uniform float uAlpha;
  varying float vFade;
  #include <fog_pars_fragment>
  void main() {
    if (vFade < 0.01) discard;
    gl_FragColor = vec4(uColor, uAlpha * vFade);
    #include <fog_fragment>
  }`;

export function createRain() {
  const pos = new Float32Array(MAX_DROPS * 2 * 3), end = new Float32Array(MAX_DROPS * 2);
  let seed = 12345;
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  for (let i = 0; i < MAX_DROPS; i++) {
    const x = rnd() * BOX[0], y = rnd() * BOX[1], z = rnd() * BOX[2];
    for (let k = 0; k < 2; k++) { pos.set([x, y, z], (i * 2 + k) * 3); end[i * 2 + k] = k; }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aEnd', new THREE.BufferAttribute(end, 1));
  geo.setDrawRange(0, 0);
  const material = new THREE.ShaderMaterial({
    vertexShader, fragmentShader, transparent: true, depthWrite: false, fog: true,
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {
      uTime: { value: 0 }, uLen: { value: 0.5 }, uSpeed: { value: 9 }, uWind: { value: 1 }, uAlpha: { value: 0.4 },
      uCam: { value: new THREE.Vector3() }, uBox: { value: new THREE.Vector3(...BOX) }, uColor: { value: new THREE.Color(0xb8c0c8) },
      uCovers: { value: Array.from({ length: MAX_COVERS }, () => new THREE.Vector4()) },
      uCoverY: { value: new Array(MAX_COVERS).fill(0) }, uNCovers: { value: 0 },
    }]),
  });
  const mesh = new THREE.LineSegments(geo, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 1e6 + 1;          // depois do céu (que é desenhado por último entre os opacos)
  mesh.visible = false;
  mesh.name = 'chuva';
  const u = material.uniforms;
  let budget = 1600, kind = null, k = 0;

  function refresh() {
    const s = kind && STYLE[kind];
    const n = s ? Math.round(budget * s.share * k) : 0;
    geo.setDrawRange(0, n * 2);
    mesh.visible = n > 0;
    if (!s) return;
    u.uLen.value = s.len; u.uSpeed.value = s.speed; u.uWind.value = s.wind; u.uAlpha.value = s.alpha * (0.5 + 0.5 * k);
  }

  return {
    mesh,
    /** Quantas gotas no máximo (qualidade / opção de efeitos). 0 desliga só o visual; o clima continua. */
    setBudget(n) { budget = Math.max(0, Math.min(MAX_DROPS, n | 0)); refresh(); },
    /** O que cai (precipAt) e a cor da luz do céu (hex) para as gotas não brilharem à noite. */
    setPrecip(p, skyHex, night) {
      kind = p.kind; k = p.k; refresh();
      u.uColor.value.setHex(skyHex).lerp(WHITE, 0.45).multiplyScalar(night ? (STYLE[kind]?.night ?? 0.6) : 1);   // garoa à noite: fina, mas visível contra as luzes
    },
    /** Coberturas da região: as mais próximas do ponto (no máximo 32). */
    setCovers(covers, near = { x: 0, z: 0 }) {
      const list = [...(covers || [])].sort((a, b) => dist(a, near) - dist(b, near)).slice(0, MAX_COVERS);
      list.forEach((c, i) => { u.uCovers.value[i].set(c.x0, c.z0, c.x1, c.z1); u.uCoverY.value[i] = c.y; });
      u.uNCovers.value = list.length;
    },
    /** Por quadro: tempo real (s) e posição da câmera. */
    update(seconds, camPos) { if (mesh.visible) { u.uTime.value = seconds % 1000; u.uCam.value.copy(camPos); } },
    dispose() { geo.dispose(); material.dispose(); },
  };
}

const WHITE = new THREE.Color(0xffffff);
const dist = (c, p) => Math.hypot((c.x0 + c.x1) / 2 - p.x, (c.z0 + c.z1) / 2 - p.z);
