import * as THREE from 'three';

// Luzes da cidade sem luz de verdade (11.1c). Cada luz real do Three.js pesa em todos os pixels no Android; aqui:
// - halo de cada lâmpada: UM objeto Points para a região inteira (brilho redondo feito no shader, sem textura);
// - luz no chão embaixo de cada poste: UM InstancedMesh de quadrados com degradê radial no shader;
// - lâmpada e janelas: materiais com emissive (ver applyDaylight em region.js).
// Cada poste tem um atraso próprio (aOn) para acenderem um de cada vez ao anoitecer. Aditivo, sem escrever profundidade.

const WARM = new THREE.Color(0xffc477);

const haloShader = {
  vertexShader: /* glsl */`
    attribute float aOn;
    uniform float uLevel, uScale, uFar;
    varying float vI;
    void main() {
      vec4 mv = modelViewMatrix * vec4(position, 1.0);
      float on = clamp((uLevel * 1.35 - aOn * 0.35) * 3.0, 0.0, 1.0);
      vI = on * (1.0 - smoothstep(uFar * 0.6, uFar, -mv.z));
      gl_PointSize = 2.6 * uScale / -mv.z;
      gl_Position = projectionMatrix * mv;
    }`,
  fragmentShader: /* glsl */`
    uniform vec3 uColor;
    varying float vI;
    void main() {
      vec2 p = gl_PointCoord * 2.0 - 1.0;
      float r = dot(p, p);
      float a = (exp(-r * 4.5) * 0.55 + exp(-r * 40.0) * 0.6) * vI;
      if (a < 0.003) discard;
      gl_FragColor = vec4(uColor * a, 1.0);
    }`,
};

const poolShader = {
  vertexShader: /* glsl */`
    attribute float aOn;
    uniform float uLevel;
    varying vec2 vUv; varying float vI;
    void main() {
      vUv = uv * 2.0 - 1.0;
      vI = clamp((uLevel * 1.35 - aOn * 0.35) * 3.0, 0.0, 1.0);
      gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
    }`,
  fragmentShader: /* glsl */`
    uniform vec3 uColor;
    varying vec2 vUv; varying float vI;
    void main() {
      float r = dot(vUv, vUv);
      float a = smoothstep(1.0, 0.0, r) * 0.28 * vI;
      if (a < 0.003) discard;
      gl_FragColor = vec4(uColor * a, 1.0);
    }`,
};

const POOL_R = 4.2;

/** lights: [{ x, y, z, ground }] de todos os setores. Retorna { group, setLevel(t), setScale(px), dispose() } ou null sem postes. */
export function createCityLights(lights) {
  if (!lights.length) return null;
  const group = new THREE.Group();
  group.name = 'luzes-da-cidade';
  // Atraso por poste: fixo pela posição (o mesmo poste acende sempre no mesmo momento)
  const delay = lights.map((l) => { const h = Math.sin(l.x * 3.17 + l.z * 7.71) * 9876.5; return h - Math.floor(h); });

  const add = { blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false };
  const hu = { uLevel: { value: 0 }, uScale: { value: 400 }, uFar: { value: 70 }, uColor: { value: WARM } };
  const hg = new THREE.BufferGeometry();
  hg.setAttribute('position', new THREE.Float32BufferAttribute(lights.flatMap((l) => [l.x, l.y, l.z]), 3));
  hg.setAttribute('aOn', new THREE.Float32BufferAttribute(delay, 1));
  const halos = new THREE.Points(hg, new THREE.ShaderMaterial({ ...haloShader, uniforms: hu, ...add }));
  halos.frustumCulled = false;
  halos.renderOrder = 1e6 + 1;     // depois do céu

  const pu = { uLevel: hu.uLevel, uColor: { value: WARM } };
  const pg = new THREE.PlaneGeometry(POOL_R * 2, POOL_R * 2).rotateX(-Math.PI / 2);
  pg.setAttribute('aOn', new THREE.InstancedBufferAttribute(new Float32Array(delay), 1));
  const pools = new THREE.InstancedMesh(pg, new THREE.ShaderMaterial({ ...poolShader, uniforms: pu, ...add,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), lights.length);
  const m = new THREE.Matrix4();
  lights.forEach((l, i) => pools.setMatrixAt(i, m.makeTranslation(l.x, l.ground + 0.02, l.z)));
  pools.frustumCulled = false;
  pools.renderOrder = 1e6 + 1;

  group.add(pools, halos);
  let level = -1;
  return {
    group,
    count: lights.length,
    /** 0 apagado … 1 tudo aceso. Esconde tudo de dia (custo zero). */
    setLevel(t) {
      if (t === level) return;
      level = t;
      hu.uLevel.value = t;
      group.visible = t > 0.001;
    },
    /** Escala do halo em pixels (altura do buffer × projeção) e alcance da câmera; chamado por quadro em main.js. */
    setView(scale, far) { hu.uScale.value = scale; hu.uFar.value = far; },
    dispose() { hg.dispose(); pg.dispose(); halos.material.dispose(); pools.material.dispose(); },
  };
}
