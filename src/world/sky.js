import * as THREE from 'three';

// Cúpula do céu (etapa 11.1b): degradê horizonte → topo, Sol (disco + brilho), Lua com fase e estrelas, num shader simples.
// Desempenho (Android): desenhada DEPOIS da cena, na profundidade máxima: só os pixels onde aparece céu rodam o shader
// (nada de pintar a tela toda e depois cobrir). Uma malha, um material, sem textura. Sem neblina.
// Os valores vêm de daylight.js/celestial.js (applySky em region.js, uma vez por minuto de jogo).
// Nuvens (11.2a): ruído procedural (value noise, 2 ou 3 oitavas conforme a qualidade) num plano acima da cidade,
// cobertura vinda de clouds.js, movimento lento pelo tempo do jogo (um único uniforme por quadro). Também só nos pixels de céu.

const SUN_R = 0.026, MOON_R = 0.034;   // raio aparente (rad); maiores que o real para ler bem em tela pequena

const vertexShader = /* glsl */`
  varying vec3 vDir;
  void main() {
    vDir = position;
    vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    gl_Position = p.xyww;            // profundidade = 1: fica atrás de tudo e só pinta onde não há cena
  }`;

const fragmentShader = /* glsl */`
  uniform vec3 uHorizon, uZenith, uSunColor, uSunDir, uMoonDir;
  uniform float uSunVis, uMoonVis, uMoonGlow, uStars, uSunCos, uMoonCos;
  uniform float uCover, uCloudT;
  uniform vec3 uCloudLit, uCloudShade;
  varying vec3 vDir;
  float hash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float hash2(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
  float vnoise(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash2(i), hash2(i + vec2(1.0, 0.0)), f.x), mix(hash2(i + vec2(0.0, 1.0)), hash2(i + vec2(1.0, 1.0)), f.x), f.y);
  }
  float fbm(vec2 p) {
    float v = 0.5 * vnoise(p); p = p * 2.03 + vec2(17.1, 3.7);
    v += 0.28 * vnoise(p);
  #if CLOUD_OCT > 2
    p = p * 2.01 + vec2(5.3, 11.9); v += 0.14 * vnoise(p);
    return v / 0.92;
  #else
    return v / 0.78;
  #endif
  }
  void main() {
    vec3 d = normalize(vDir);
    float y = max(d.y, 0.0);
    vec3 col = mix(uHorizon, uZenith, pow(y, 0.55));

    // Sol: brilho largo + disco
    float sd = dot(d, uSunDir);
    float sunUp = smoothstep(-0.1, 0.04, uSunDir.y);
    col += uSunColor * (pow(max(sd, 0.0), 10.0) * 0.22 + pow(max(sd, 0.0), 160.0) * 0.5) * sunUp;
    col = mix(col, mix(uSunColor, vec3(1.0, 0.98, 0.93), 0.65), smoothstep(uSunCos - 0.00006, uSunCos + 0.00004, sd) * sunUp * uSunVis);

    // Estrelas (noite, longe do horizonte)
    if (uStars > 0.0 && d.y > 0.02) {
      float h = hash(floor(d * 170.0));
      col += vec3(0.85, 0.88, 1.0) * step(0.9968, h) * uStars * smoothstep(0.02, 0.3, d.y) * (0.5 + 0.5 * fract(h * 91.7));
    }

    // Lua: disco com a parte iluminada virada para o Sol (a fase sai da geometria); um pouco de luz cinzenta no lado escuro
    float md = dot(d, uMoonDir);
    col += vec3(0.55, 0.6, 0.72) * pow(max(md, 0.0), 220.0) * uMoonGlow;
    if (md > uMoonCos - 0.0004 && uMoonVis > 0.0) {
      vec3 right = normalize(cross(uMoonDir, vec3(0.0, 1.0, 0.0)) + vec3(0.0001));
      vec3 up = cross(right, uMoonDir);
      float r = sqrt(1.0 - uMoonCos * uMoonCos);
      vec2 uv = vec2(dot(d, right), dot(d, up)) / r;
      float rr = dot(uv, uv);
      float disk = 1.0 - smoothstep(0.82, 1.0, rr);
      vec3 n = uv.x * right + uv.y * up - sqrt(max(0.0, 1.0 - rr)) * uMoonDir;
      float lit = smoothstep(-0.06, 0.1, dot(n, uSunDir));
      float mare = 0.86 + 0.14 * sin(uv.x * 5.0 + 1.3) * sin(uv.y * 4.0 - 0.7);     // manchas suaves
      vec3 moon = vec3(0.93, 0.94, 0.96) * mare * (lit * 0.95 + 0.05);
      col = mix(col, moon, disk * uMoonVis * max(lit, 0.35 * uMoonVis));
    }

    // Nuvens: plano acima da cidade (perto do horizonte ficam finas e se fundem na cor da neblina)
    if (uCover > 0.01 && d.y > 0.0) {
      vec2 uv = d.xz / (d.y + 0.15) * 0.9;
      vec2 wind = vec2(uCloudT * 0.0021, uCloudT * 0.0008);
      float n = fbm(uv + wind) * 0.82 + 0.18 * vnoise(uv * 0.35 - wind * 0.6);
      float th = mix(0.78, 0.22, uCover);
      float a = smoothstep(th, th + 0.2, n);
      a = max(a, smoothstep(0.62, 1.0, uCover) * 0.9);                     // céu fechado: camada contínua
      a *= smoothstep(0.0, 0.16, d.y);
      float body = smoothstep(th, th + 0.45, n);                           // miolo mais escuro, bordas claras
      vec3 cc = mix(uCloudLit, uCloudShade, body * 0.75 + 0.25 * smoothstep(0.5, 1.0, uCover));
      cc += uSunColor * pow(max(sd, 0.0), 6.0) * 0.35 * sunUp * (1.0 - body * 0.6);   // borda acesa perto do Sol
      col = mix(col, cc, a * 0.94);
    }
    gl_FragColor = vec4(col, 1.0);
  }`;

let cloudOct = 3;
const skies = new Set();
/** Qualidade das nuvens: 2 oitavas no baixo, 3 nos outros. Vale para os céus existentes e os próximos. */
export function setCloudDetail(oct) {
  cloudOct = oct >= 3 ? 3 : 2;
  for (const s of skies) if (s.material.defines.CLOUD_OCT !== cloudOct) { s.material.defines.CLOUD_OCT = cloudOct; s.material.needsUpdate = true; }
}

export function createSky() {
  const material = new THREE.ShaderMaterial({
    vertexShader, fragmentShader,
    uniforms: {
      uHorizon: { value: new THREE.Color() }, uZenith: { value: new THREE.Color() }, uSunColor: { value: new THREE.Color() },
      uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uMoonDir: { value: new THREE.Vector3(0, -1, 0) },
      uSunVis: { value: 1 }, uMoonVis: { value: 0 }, uMoonGlow: { value: 0 }, uStars: { value: 0 },
      uSunCos: { value: Math.cos(SUN_R) }, uMoonCos: { value: Math.cos(MOON_R) },
      uCover: { value: 0 }, uCloudT: { value: 0 }, uCloudLit: { value: new THREE.Color() }, uCloudShade: { value: new THREE.Color() },
    },
    defines: { CLOUD_OCT: cloudOct },
    side: THREE.BackSide, depthWrite: false, depthTest: true, depthFunc: THREE.LessEqualDepth, fog: false,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 1e6;            // depois de toda a cena opaca
  mesh.name = 'ceu';
  skies.add(mesh);
  mesh.addEventListener('removed', () => skies.delete(mesh));
  return mesh;
}

const blend = (a, b, t) => {
  const c = (s) => [(a >> s) & 255, (b >> s) & 255];
  return [16, 8, 0].reduce((acc, s) => { const [x, y] = c(s); return acc | (Math.round(x + (y - x) * t) << s); }, 0);
};

/** Movimento das nuvens: minutos de jogo contínuos (chamado a cada quadro; só um número). */
export function setCloudTime(sky, minutes) { sky.material.uniforms.uCloudT.value = minutes % 100000; }

/** L = daylightAt(min) (com sun/moon de celestial), já com cloudyLight. Atualiza os uniformes do céu. */
export function updateSky(sky, L, sunDirV, cover = 0) {
  const u = sky.material.uniforms;
  u.uHorizon.value.setHex(L.sky);
  // Topo: mais azul de dia, mais escuro de noite
  const day = blend(L.sky, 0x6f9ccc, 0.45), night = blend(L.sky, 0x1d2a48, 0.5);   // céu urbano: azul-escuro, não preto
  u.uZenith.value.setHex(blend(day, night, L.nightW));
  u.uSunColor.value.setHex(L.sun);
  u.uSunDir.value.set(...sunDirV);
  u.uSunVis.value = 1;
  const m = L.moon;
  u.uMoonDir.value.set(...m.dir);
  const above = Math.min(1, Math.max(0, (m.dir[1] + 0.03) * 12));
  u.uMoonVis.value = above * (0.3 + 0.7 * L.nightW);                 // de dia, Lua clarinha; à noite, nítida
  u.uMoonGlow.value = above * L.nightW * m.illum * 0.35;
  u.uStars.value = L.nightW * (1 - 0.55 * m.illum * m.up);           // Lua cheia apaga parte das estrelas
  // Nuvens: de dia brancas tingidas pela cor do Sol (douradas no fim da tarde); à noite cinza-alaranjadas (luz da cidade embaixo)
  u.uCover.value = cover;
  const w = L.nightW;
  const lit = blend(blend(0xf2f1ee, L.sun, 0.3), 0x6e5d57, w);
  const shade = blend(blend(blend(L.sky, 0x7d8894, 0.6), 0x3b3a42, w), 0x000000, 0.18 * cover * (1 - w));
  u.uStars.value *= 1 - 0.85 * cover;                                  // estrelas somem atrás do céu fechado
  u.uCloudLit.value.setHex(lit);
  u.uCloudShade.value.setHex(shade);
}
