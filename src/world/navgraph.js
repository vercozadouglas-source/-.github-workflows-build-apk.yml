// Grafos de caminhos por região. Lapa: pontos ligados por linhas retas livres de obstáculos.
// Usado pelos NPCs para andar entre os lugares da agenda. yaw = para onde olham ao chegar.
export const NODES = {
  pracaC:   { x: 0, z: 2 },
  barraca:  { x: -14, z: 5.4, yaw: Math.PI },        // atrás do balcão da Dona Cida
  sinal:    { x: -3, z: 9.6, yaw: Math.PI },         // beira da praça, junto à faixa
  escadaPe: { x: 0, z: -12.5 },
  patamar:  { x: 0, z: -21.9 },
  topo:     { x: 0, z: -31 },
  topoL:    { x: 7.5, z: -31 },
  mirante:  { x: 7.5, z: -16.4, yaw: 0 },            // olhando a praça e a cidade
  ruaC:     { x: 0, z: 14 },
  ruaO:     { x: -39.5, z: 14 },
  ruaL:     { x: 30, z: 14 },
  saidaO:   { x: -44, z: 14 },                       // saída do mapa (Dona Cida vai para casa)
  viaRua:   { x: 42.8, z: 14 },
  viaN:     { x: 43.2, z: -15, yaw: Math.PI / 2 },
  viaS:     { x: 44, z: 24 },
  jorgeCama:{ x: 45.5, z: 28, yaw: -Math.PI / 2 },
  becoS:    { x: -39.5, z: 8 },
  becoMeio: { x: -40.5, z: -1.6, yaw: -Math.PI / 2 },  // sentado no chão, encostado na parede
  becoN:    { x: -39.5, z: -11 },
  descanso: { x: -47, z: -18 },
  marq1:    { x: -52.5, z: -24.2, yaw: Math.PI / 2 },
  // 11.7a: caminho até o vão atrás da caçamba (Kelly) e a esquina onde ela trabalha à noite
  viaFim:   { x: 41.5, z: -36.5 },
  vaoPorta: { x: 39.6, z: -39.8 },
  vaoFresta:{ x: 38.6, z: -41.6 },
  vaoDentro:{ x: 39.8, z: -43.4 },
  vaoCama:  { x: 41.2, z: -44.8, yaw: Math.PI },   // deita no colchão, a cabeça a oeste
  esquina:  { x: 22, z: 14, yaw: Math.PI / 2 },    // na rua comercial, perto do ponto de ônibus
};

const EDGES = [
  ['pracaC', 'barraca'], ['pracaC', 'sinal'], ['pracaC', 'escadaPe'], ['escadaPe', 'patamar'], ['patamar', 'topo'],
  ['topo', 'topoL'], ['topoL', 'mirante'], ['pracaC', 'ruaC'], ['sinal', 'ruaC'], ['ruaC', 'ruaO'], ['ruaC', 'ruaL'],
  ['ruaO', 'saidaO'], ['ruaL', 'viaRua'], ['viaRua', 'viaN'], ['viaRua', 'viaS'], ['viaS', 'jorgeCama'],
  ['ruaO', 'becoS'], ['becoS', 'becoMeio'], ['becoMeio', 'becoN'], ['becoN', 'descanso'], ['descanso', 'marq1'],
  ['viaN', 'viaFim'], ['viaFim', 'vaoPorta'], ['vaoPorta', 'vaoFresta'], ['vaoFresta', 'vaoDentro'], ['vaoDentro', 'vaoCama'],
  ['ruaC', 'esquina'], ['esquina', 'ruaL'],
];

/** Grafo de caminhos de uma região: pontos + ligações retas livres de obstáculos. Cada região tem o seu. */
export function createNavGraph(nodes, edges) {
  const adj = {};
  for (const [a, b] of edges) { (adj[a] ||= []).push(b); (adj[b] ||= []).push(a); }
  function nearestNode(x, z) {
    let best = null, bd = Infinity;
    for (const [id, n] of Object.entries(nodes)) {
      const d = (n.x - x) ** 2 + (n.z - z) ** 2;
      if (d < bd) { bd = d; best = id; }
    }
    return best;
  }
  /** Caminho (lista de ids) de `from` até `to`, por busca em largura. */
  function findPath(from, to) {
    if (from === to) return [to];
    const prev = { [from]: null }, queue = [from];
    while (queue.length) {
      const cur = queue.shift();
      for (const nx of adj[cur] || []) {
        if (nx in prev) continue;
        prev[nx] = cur;
        if (nx === to) {
          const path = [to];
          for (let p = cur; p !== null; p = prev[p]) path.unshift(p);
          return path;
        }
        queue.push(nx);
      }
    }
    return null;
  }
  return { NODES: nodes, EDGES: edges, nearestNode, findPath };
}

// Grafo da Lapa (padrão dos NPCs sem `nav` no perfil). Os nomes antigos continuam exportados.
export const LAPA_NAV = createNavGraph(NODES, EDGES);
export const nearestNode = LAPA_NAV.nearestNode;
export const findPath = LAPA_NAV.findPath;
