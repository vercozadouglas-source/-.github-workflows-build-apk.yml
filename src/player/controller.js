// Movimentação do jogador: só dados e física simples, sem Three.js.
// Colisão: círculo (no plano XZ) contra caixas alinhadas aos eixos (AABB).
// Degraus de até STEP metros são subidos automaticamente (escadarias, meio-fio).

export const PLAYER = {
  radius: 0.3,
  height: 1.7,
  walk: 1.9,        // m/s
  run: 3.9,         // m/s
  accel: 12,        // resposta ao acelerar (1/s)
  decel: 14,        // resposta ao parar (1/s)
  gravity: 20,      // m/s²
  step: 0.36,       // altura máxima de degrau
  maxPitch: 1.48,   // ~85°
};

export function createPlayer(x, y, z, yaw = 0) {
  return { pos: { x, y, z }, vel: { x: 0, y: 0, z: 0 }, yaw, pitch: 0, onGround: true, speed: 0, seated: false };
}

export function updatePlayer(p, a, colliders, dt) {
  // Olhar
  p.yaw -= a.lookDX;
  p.pitch = Math.max(-PLAYER.maxPitch, Math.min(PLAYER.maxPitch, p.pitch - a.lookDY));
  a.lookDX = a.lookDY = 0;

  // Velocidade desejada no plano (câmera olha para -Z com yaw 0)
  const sin = Math.sin(p.yaw), cos = Math.cos(p.yaw);
  const mag = Math.min(1, Math.hypot(a.moveX, a.moveY));
  const top = (a.run ? PLAYER.run : PLAYER.walk) * (a.speedMult ?? 1);
  let tx = 0, tz = 0;
  if (mag > 0) {
    // direita = (cos, -sin), frente = (-sin, -cos)
    tx = (cos * a.moveX - sin * a.moveY) * top;
    tz = (-sin * a.moveX - cos * a.moveY) * top;
  }
  const k = 1 - Math.exp(-(mag > 0 ? PLAYER.accel : PLAYER.decel) * dt);
  p.vel.x += (tx - p.vel.x) * k;
  p.vel.z += (tz - p.vel.z) * k;
  if (Math.abs(p.vel.x) < 1e-4) p.vel.x = 0;
  if (Math.abs(p.vel.z) < 1e-4) p.vel.z = 0;

  p.pos.x += p.vel.x * dt;
  p.pos.z += p.vel.z * dt;
  resolveWalls(p, colliders);
  updateVertical(p, colliders, dt);
  p.speed = Math.hypot(p.vel.x, p.vel.z);
}

function resolveWalls(p, colliders) {
  const r = PLAYER.radius;
  for (let iter = 0; iter < 3; iter++) {
    let hit = false;
    for (const b of colliders) {
      if (b.maxY <= p.pos.y + PLAYER.step) continue;      // dá para subir
      if (b.minY >= p.pos.y + PLAYER.height) continue;    // acima da cabeça
      const cx = clamp(p.pos.x, b.minX, b.maxX), cz = clamp(p.pos.z, b.minZ, b.maxZ);
      let dx = p.pos.x - cx, dz = p.pos.z - cz;
      const d2 = dx * dx + dz * dz;
      if (d2 >= r * r) continue;
      hit = true;
      let nx, nz, push;
      if (d2 > 1e-10) {
        const d = Math.sqrt(d2);
        nx = dx / d; nz = dz / d; push = r - d;
      } else {
        // centro dentro da caixa: sai pelo lado de menor penetração
        const opts = [
          [p.pos.x - b.minX, -1, 0], [b.maxX - p.pos.x, 1, 0],
          [p.pos.z - b.minZ, 0, -1], [b.maxZ - p.pos.z, 0, 1],
        ].sort((m, n) => m[0] - n[0]);
        [push, nx, nz] = opts[0]; push += r;
      }
      p.pos.x += nx * push; p.pos.z += nz * push;
      const vn = p.vel.x * nx + p.vel.z * nz;              // desliza na parede
      if (vn < 0) { p.vel.x -= vn * nx; p.vel.z -= vn * nz; }
    }
    if (!hit) break;
  }
}

function groundBelow(p, colliders) {
  const r = PLAYER.radius * 0.6;
  let g = 0;
  for (const b of colliders) {
    if (b.maxY > p.pos.y + PLAYER.step + 1e-3) continue;
    if (p.pos.x + r < b.minX || p.pos.x - r > b.maxX || p.pos.z + r < b.minZ || p.pos.z - r > b.maxZ) continue;
    if (b.maxY > g) g = b.maxY;
  }
  return g;
}

function updateVertical(p, colliders, dt) {
  const g = groundBelow(p, colliders);
  const above = p.pos.y - g;
  if (above <= 0) {                                    // subiu degrau ou está no chão
    p.pos.y = g; p.vel.y = 0; p.onGround = true;
  } else if (p.onGround && above <= PLAYER.step) {     // desce degrau sem "pular"
    p.pos.y = g; p.vel.y = 0;
  } else {                                             // caindo
    p.onGround = false;
    p.vel.y -= PLAYER.gravity * dt;
    p.pos.y += p.vel.y * dt;
    if (p.pos.y <= g) { p.pos.y = g; p.vel.y = 0; p.onGround = true; }
  }
}

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
