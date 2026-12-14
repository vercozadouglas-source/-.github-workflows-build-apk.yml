// Auditoria do mapa (etapa 11.4): o que existe em cada região e onde há espaço vazio. Só lê as definições das regiões
// (sem navegador, sem Three.js). Uso: node scripts/audit-map.mjs [saída.json]
// - Caixas por material (com/sem colisão), pontos de interesse, itens no chão, postes, coberturas, lugares dos NPCs.
// - Grade de 1 m: célula "andável" = dentro de um setor e fora de colisor alto; "vazia" = andável e a mais de VAZIO m de
//   qualquer conteúdo (objeto pequeno, ponto de interesse, item, poste, lugar de NPC). Fachadas contam como conteúdo só na borda.
// - Comida e recicláveis por dia: itens do chão (24 h / tempo de reaparecimento).
import { writeFileSync } from 'node:fs';
import { REGIONS } from '../src/world/regions.js';
import { perDay as rate } from '../src/world/respawn.js';
import { NODES as LAPA_NODES } from '../src/world/navgraph.js';
import { ITEMS } from '../src/inventory/items.js';

const VAZIO = 5;            // m
const PROP_MAX_AREA = 8;    // m²: caixa menor que isso, com altura, conta como objeto (banco, lixeira, caixote, poste...)
const COMIDA = ['manga', 'pao', 'lata_feijao', 'marmita', 'cafe'];
const RECICLAVEL = ['latinha', 'garrafa_vazia', 'papelao'];

async function navNodes(id) {
  if (id === 'lapa') return LAPA_NODES;
  if (id === 'santaTeresa') { const m = await import('../src/world/regions/santaTeresaNav.js'); return m.ST_NAV.NODES; }
  return {};
}

const out = {};
for (const def of Object.values(REGIONS)) {
  const boxes = [], pois = [], lights = [], covers = [];
  const sectors = [];
  for (const s of def.sectors) {
    const b = {
      box(mat, x0, y0, z0, x1, y1, z1, collide = true) {
        if (x1 < x0) [x0, x1] = [x1, x0];
        if (z1 < z0) [z0, z1] = [z1, z0];
        boxes.push({ s: s.id, mat, x0, y0, z0, x1, y1, z1, collide });
      },
      poi(type, x, y, z, extra = {}) { pois.push({ type, x, y, z, s: s.id, ...extra }); },
      light(x, y, z, ground) { lights.push({ x, z }); },
      cover(x0, z0, x1, z1, y) { covers.push({ x0: Math.min(x0, x1), z0: Math.min(z0, z1), x1: Math.max(x0, x1), z1: Math.max(z0, z1), y }); },
    };
    s.build(b);
    sectors.push({ id: s.id, name: s.name, area: s.area });
  }
  for (const p of def.pois || []) pois.push({ ...p, fixed: true });
  const nodes = Object.entries(await navNodes(def.id)).map(([id, n]) => ({ id, x: n.x, z: n.z }));

  // Classificação das caixas
  const area = (b) => (b.x1 - b.x0) * (b.z1 - b.z0);
  const h = (b) => b.y1 - b.y0;
  // Superfície de um ponto = colisor grande mais alto que o cobre. Se é de material de chão (calçada, asfalto, concreto, azulejo
  // da escada, paralelepípedo), dá para pisar; se é prédio/muro (reboco, tijolo, metal...) e sobe mais de 1 m, está bloqueado.
  const FLOOR_MATS = new Set(['asphalt', 'pavement', 'cobble', 'concrete', 'concreteS', 'azulejo', 'wood']);
  const big = boxes.filter((b) => b.collide && area(b) > PROP_MAX_AREA);
  const within = (x, z, b) => x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1;
  const topAt = (x, z) => { let t = null; for (const b of big) if (within(x, z, b) && (!t || b.y1 > t.y1)) t = b; return t; };
  const blocked = (x, z) => { const t = topAt(x, z); return !!t && !FLOOR_MATS.has(t.mat) && h(t) > 1.0; };
  const floorAt = (x, z) => { const t = topAt(x, z); return t && FLOOR_MATS.has(t.mat) ? t.y1 : 0; };
  const steps = boxes.filter((b) => b.collide && FLOOR_MATS.has(b.mat) && area(b) <= PROP_MAX_AREA);
  // Sem colisor grande embaixo: degrau (escada) ou fora do chão (não conta)
  const surfaceMat = (x, z) => topAt(x, z)?.mat || (steps.some((b) => within(x, z, b)) ? 'degrau' : null);
  // Objeto de rua: pequeno, com altura, não é placa de fachada (janela, porta), não é degrau/pilar maciço e começa perto do chão
  const props = boxes.filter((b) => {
    if (h(b) <= 0.15 || area(b) > PROP_MAX_AREA || Math.min(b.x1 - b.x0, b.z1 - b.z0) < 0.12) return false;
    if (FLOOR_MATS.has(b.mat) && h(b) > 1.2) return false;
    const cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2;
    return b.y0 <= floorAt(cx, cz) + 1.0 && !blocked(cx, cz);
  });
  const content = [
    ...props.map((b) => ({ x: (b.x0 + b.x1) / 2, z: (b.z0 + b.z1) / 2 })),
    ...pois, ...lights, ...(def.pickups || []), ...nodes,
    // Cobertura pequena (ponto de ônibus/bonde, toldo, banca) é um marco no chão, mesmo com peças finas. Cobertura grande (viaduto) não.
    ...covers.filter((c) => (c.x1 - c.x0) * (c.z1 - c.z0) <= 12).map((c) => ({ x: (c.x0 + c.x1) / 2, z: (c.z0 + c.z1) / 2 })),
  ];

  // Grade
  const cells = [];
  const inside = (x, z, b) => x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1;
  const per = {};
  for (const sec of sectors) {
    const [ax0, az0, ax1, az1] = sec.area;
    const st = (per[sec.id] = { name: sec.name, andavel: 0, vazio: 0, rua: 0, objetos: 0, itens: 0, pois: 0 });
    for (let x = ax0 + 0.5; x < ax1; x += 1) for (let z = az0 + 0.5; z < az1; z += 1) {
      if (blocked(x, z)) continue;
      const sm = surfaceMat(x, z);
      if (!sm) continue;
      if (sm === 'asphalt') { st.rua++; cells.push({ x, z, s: sec.id, empty: false, rua: true }); continue; }   // pista: vazia de propósito
      st.andavel++;
      let d = Infinity;
      for (const c of content) { const dd = Math.hypot(c.x - x, c.z - z); if (dd < d) d = dd; if (d < VAZIO) break; }
      const empty = d >= VAZIO;
      if (empty) st.vazio++;
      cells.push({ x, z, s: sec.id, empty });
    }
    const inSec = (p) => p.x >= ax0 && p.x <= ax1 && p.z >= az0 && p.z <= az1;
    st.objetos = props.filter((b) => inSec({ x: (b.x0 + b.x1) / 2, z: (b.z0 + b.z1) / 2 })).length;
    st.itens = (def.pickups || []).filter(inSec).length;
    st.pois = pois.filter(inSec).length;
  }

  // Manchas vazias (componentes conexos) para escolher capturas
  const key = (x, z) => `${x},${z}`;
  const emptySet = new Map(cells.filter((c) => c.empty).map((c) => [key(c.x, c.z), c]));
  const seen = new Set(), blobs = [];
  for (const c of emptySet.values()) {
    const k0 = key(c.x, c.z); if (seen.has(k0)) continue;
    const q = [c]; seen.add(k0); const list = [];
    while (q.length) {
      const a = q.pop(); list.push(a);
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const k = key(a.x + dx, a.z + dz); const n = emptySet.get(k);
        if (n && !seen.has(k)) { seen.add(k); q.push(n); }
      }
    }
    if (list.length >= 12) {
      const mx = list.reduce((s, a) => s + a.x, 0) / list.length, mz = list.reduce((s, a) => s + a.z, 0) / list.length;
      const rep = list.reduce((best, a) => (Math.hypot(a.x - mx, a.z - mz) < Math.hypot(best.x - mx, best.z - mz) ? a : best));   // célula real da mancha
      blobs.push({ m2: list.length, x: rep.x, z: rep.z, y: +(floorAt(rep.x, rep.z) + 0.05).toFixed(2), s: rep.s });
    }
  }
  blobs.sort((a, b) => b.m2 - a.m2);

  // Comida x recicláveis no chão, por dia
  const perDay = { comida: 0, reciclavel: 0, outros: 0, lista: [] };
  for (const p of def.pickups || []) {
    if (ITEMS[p.item]?.quest || p.respawnH > 1000) continue;
    const n = +rate(p).toFixed(2);
    const cat = COMIDA.includes(p.item) ? 'comida' : RECICLAVEL.includes(p.item) ? 'reciclavel' : 'outros';
    perDay[cat] = +(perDay[cat] + n).toFixed(2);
    perDay.lista.push(`${p.item} (a cada ${p.respawnH} h${p.window ? `, só das ${p.window[0]} às ${p.window[1]} h` : ''}${p.spots ? `, ${p.spots.length + 1} lugares` : ''})`);
  }

  out[def.id] = { name: def.name, sectors, per, blobs: blobs.slice(0, 8), perDay, boxes, props: props.map((b) => [b.x0, b.z0, b.x1, b.z1]), pois, lights, covers, pickups: def.pickups || [], nodes, cells };
}

const file = process.argv[2];
if (file) writeFileSync(file, JSON.stringify(out));
for (const [id, r] of Object.entries(out)) {
  console.log(`\n${r.name} (${id})`);
  for (const [sid, s] of Object.entries(r.per)) console.log(`  ${s.name.padEnd(24)} andável ${String(s.andavel).padStart(5)} m² (+ pista ${s.rua}) · vazio ${String(s.vazio).padStart(4)} m² (${Math.round(100 * s.vazio / Math.max(1, s.andavel))}%) · objetos ${s.objetos} · itens ${s.itens} · pontos ${s.pois}`);
  console.log(`  maiores manchas vazias: ${r.blobs.map((b) => `${b.m2} m² em (${b.x}, ${b.z}) ${b.s}`).join(' · ')}`);
  console.log(`  por dia no chão: comida ${r.perDay.comida} · recicláveis ${r.perDay.reciclavel} · outros ${r.perDay.outros}`);
}
