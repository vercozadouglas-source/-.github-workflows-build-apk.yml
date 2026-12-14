import { TIME } from '../core/clock.js';
import { LAPA_NAV } from '../world/navgraph.js';
import { slotAt } from './schedule.js';
import { createRelationship } from './relationship.js';

// Simulação barata: cada NPC segue a agenda. Perto do jogador anda pelo grafo de caminhos;
// longe (modo abstrato) vai direto para o lugar da agenda, sem lógica por frame.
// Velocidade no ritmo original (1 min de jogo/s). Escala com o ritmo para o NPC gastar os mesmos MINUTOS DE JOGO
// num trajeto: chega nos lugares da agenda na mesma hora e as rondas (spots/every) continuam com tempo parado no lugar.
const SPEED = 1.15;      // m/s em 1 min/s
let NEAR = 45;           // até aqui o NPC anda de verdade (muda com a qualidade: "objetos ativos")
export function setNpcNear(m) { NEAR = m; }
export const NPC_RADIUS = 0.3;

// Cada NPC anda no grafo da própria região (perfil.nav); sem nav, Lapa.
const navOf = (p) => p.nav || LAPA_NAV;

/** Garante o estado salvável de cada NPC (confiança/memória/posição) dentro de `state.npcs`. */
export function initNpcState(state, profiles) {
  state.npcs ||= {};
  for (const p of profiles) {
    if (state.npcs[p.id]) continue;
    const slot = slotAt(p.agenda, state.time);
    const n = navOf(p).NODES[slot.spot];
    state.npcs[p.id] = { rel: createRelationship(), x: n.x, z: n.z, yaw: n.yaw ?? 0, spot: slot.spot };
  }
}

export function createNpcSim(profiles, state) {
  initNpcState(state, profiles);
  const list = profiles.map((p) => ({
    id: p.id, profile: p, s: state.npcs[p.id], slot: slotAt(p.agenda, state.time),
    path: [], moving: false, hidden: false,
    box: { minX: 0, maxX: 0, minY: -100, maxY: -99, minZ: 0, maxZ: 0 },
  }));
  const byId = Object.fromEntries(list.map((e) => [e.id, e]));

  function update(dt, playerPos, talkingId = null) {
    for (const e of list) {
      const s = e.s;
      e.slot = slotAt(e.profile.agenda, state.time);
      if (e.slot.spot !== s.spot) {
        s.spot = e.slot.spot;
        const { NODES, nearestNode, findPath } = navOf(e.profile);
        const route = findPath(nearestNode(s.x, s.z), s.spot) || [s.spot];
        e.path = route.map((id) => NODES[id]);
        if (e.path.length > 1 && Math.hypot(e.path[0].x - s.x, e.path[0].z - s.z) < 0.5) e.path.shift();
      }
      const near = Math.hypot(s.x - playerPos.x, s.z - playerPos.z) < NEAR;
      e.moving = false;
      if (e.id === talkingId) {
        s.yaw = Math.atan2(-(playerPos.x - s.x), -(playerPos.z - s.z));
      } else if (e.path.length) {
        if (!near) {
          const last = e.path[e.path.length - 1];
          s.x = last.x; s.z = last.z; e.path = [];
        } else {
          const t = e.path[0];
          const dx = t.x - s.x, dz = t.z - s.z, d = Math.hypot(dx, dz);
          const stepLen = SPEED * (e.profile.speed || 1) * TIME.rate * dt;
          if (d <= stepLen) { s.x = t.x; s.z = t.z; e.path.shift(); }
          else { s.x += (dx / d) * stepLen; s.z += (dz / d) * stepLen; }
          s.yaw = Math.atan2(-dx, -dz);
          e.moving = true;
        }
      }
      if (!e.path.length && !e.moving && e.id !== talkingId) {
        const n = navOf(e.profile).NODES[s.spot];
        if (n?.yaw != null) s.yaw = n.yaw;
      }
      e.hidden = !!e.slot.hidden && !e.path.length;
      e.pose = e.moving ? 'andando' : (e.slot.pose || 'em_pe');
      // Colisor para o jogador não atravessar (deitado/escondido: sem colisão)
      const solid = !e.hidden && e.pose !== 'deitado' && e.profile.kind !== 'animal';   // animal não bloqueia o jogador
      const r = NPC_RADIUS;
      Object.assign(e.box, solid
        ? { minX: s.x - r, maxX: s.x + r, minZ: s.z - r, maxZ: s.z + r, minY: -1, maxY: 2 }
        : { minY: -100, maxY: -99 });
    }
  }

  /** NPC mais próximo à frente do jogador (para "Conversar"), ou null. */
  function findNpc(pos, yaw, reach = 2.4) {
    const fx = -Math.sin(yaw), fz = -Math.cos(yaw);
    let best = null, bd = Infinity;
    for (const e of list) {
      if (e.hidden || e.profile.kind === 'animal') continue;   // animal não é alvo de conversa
      const dx = e.s.x - pos.x, dz = e.s.z - pos.z, d = Math.hypot(dx, dz);
      if (d > reach || (d > 0.9 && (dx * fx + dz * fz) / d < 0.5)) continue;
      if (d < bd) { bd = d; best = e; }
    }
    return best ? { npc: best, dist: bd } : null;
  }

  /** Depois de carregar outro estado (save ou novo jogo): liga cada NPC ao seu estado novo. */
  function rebind() {
    initNpcState(state, profiles);
    for (const e of list) {
      e.s = state.npcs[e.id]; e.slot = slotAt(e.profile.agenda, state.time); e.path = []; e.moving = false;
      // O save guarda o destino (`spot`) e a posição. Se foi salvo no meio de uma rota, retoma o caminho
      // a partir de onde parou; antes ficava parado ali (e dormia na rua se fosse hora de dormir).
      const { NODES, nearestNode, findPath } = navOf(e.profile);
      const n = NODES[e.s.spot];
      if (n && Math.hypot(n.x - e.s.x, n.z - e.s.z) > 0.5) {
        const route = findPath(nearestNode(e.s.x, e.s.z), e.s.spot) || [e.s.spot];
        e.path = route.map((id) => NODES[id]);
        if (e.path.length > 1 && Math.hypot(e.path[0].x - e.s.x, e.path[0].z - e.s.z) < 0.5) e.path.shift();
      }
    }
  }

  /** Depois de um tempo fora da região (viagem): cada NPC já está no lugar que a agenda manda agora. */
  function settle() {
    for (const e of list) {
      e.slot = slotAt(e.profile.agenda, state.time);
      const n = navOf(e.profile).NODES[e.slot.spot];
      Object.assign(e.s, { spot: e.slot.spot, x: n.x, z: n.z, yaw: n.yaw ?? e.s.yaw });
      e.path = []; e.moving = false;
    }
  }

  return { list, byId, update, findNpc, rebind, settle };
}
