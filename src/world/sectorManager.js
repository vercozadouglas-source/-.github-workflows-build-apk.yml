// Controla setores: esconde os que estão além da distância de renderização
// e informa em qual setor o jogador está (para HUD e, depois, simulação por região).
export function createSectorManager(sectors) {
  let current = null, timer = 0;
  const stats = { visible: sectors.length };

  function distXZ(b, x, z) {
    const dx = Math.max(b.min.x - x, 0, x - b.max.x);
    const dz = Math.max(b.min.z - z, 0, z - b.max.z);
    return Math.hypot(dx, dz);
  }

  return {
    stats,
    get current() { return current; },
    // Retorna o setor novo quando o jogador muda de setor; senão null.
    update(dt, pos, far) {
      timer -= dt;
      if (timer > 0) return null;
      timer = 0.2;
      let vis = 0;
      for (const s of sectors) {
        s.group.visible = distXZ(s.bounds, pos.x, pos.z) < far;
        if (s.group.visible) vis++;
      }
      stats.visible = vis;
      const here = sectors.find(({ area: [x0, z0, x1, z1] }) => pos.x >= x0 && pos.x <= x1 && pos.z >= z0 && pos.z <= z1) || null;
      if (here && here !== current) { current = here; return here; }
      return null;
    },
  };
}
