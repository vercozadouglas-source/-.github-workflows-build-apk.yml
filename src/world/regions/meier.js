import { S, building, lamp, tree, bin, busStop } from '../props.js';

// Região 2: Méier, rua de prédios residenciais com comércio no térreo (subúrbio da Zona Norte).
// ETAPA 10.1: só o trecho mínimo para testar a troca de região (rua, prédios, ponto de ônibus de volta).
// PROVISÓRIO: sem NPCs, itens ou pontos de água ainda; o conteúdo da região é a etapa 10.2.

const rua = {
  id: 'meierRua',
  name: 'Rua do Méier',
  area: [-30, -7, 30, 7],
  build(b) {
    b.box('asphalt', -30, -0.05, -4, 30, 0, 4);
    b.box('concrete', -30, 0, 4, 30, S, 7);                             // calçada sul
    b.box('concrete', -30, 0, -7, 30, S, -4);                           // calçada norte
    for (let i = 0; i < 6; i++) b.box('white', 10.6 + i * 0.6, 0, -3.4, 10.9 + i * 0.6, 0.01, 3.4);  // faixa
    for (let x = -26; x < 28; x += 6) b.box('white', x, 0, -0.06, x + 2.5, 0.01, 0.06);               // linha do meio

    // Prédios do lado sul (fachada para a rua, -z): andares altos, lojas no térreo.
    const sul = [[-30, -18, 'plasterY', 16, true], [-18, -8, 'concreteS', 22, false], [-8, 4, 'plasterB', 13, true],
      [4, 16, 'concrete', 19, true], [16, 30, 'brick', 25, false]];
    for (const [x0, x1, mat, h, shop] of sul) building(b, mat, x0, 7, x1, 15, h, '-z', { shop, awning: shop ? 'awningG' : undefined, floorH: 3 });
    // Lado norte (fachada +z)
    const norte = [[-30, -16, 'concrete', 20, true], [-16, -4, 'plasterG', 14, false], [-4, 10, 'concreteS', 24, true],
      [10, 22, 'plasterY', 16, false], [22, 30, 'brick', 12, true]];
    for (const [x0, x1, mat, h, shop] of norte) building(b, mat, x0, -15, x1, -7, h, '+z', { shop, awning: shop ? 'awningR' : undefined, floorH: 3 });

    // Fim da rua nos dois lados (por enquanto o trecho é fechado)
    building(b, 'concreteS', -38, -15, -30, 15, 18, '+x', { door: false, floorH: 3 });
    building(b, 'plasterB', 30, -15, 38, 15, 15, '-x', { door: false, floorH: 3 });

    busStop(b, 0, 5.9, '-z');                                           // volta para a Lapa (portal)
    for (const x of [-24, -12, 12, 24]) { lamp(b, x, 6.4); lamp(b, x + 6, -6.4); }
    for (const x of [-20, 20]) tree(b, x, 5.2, S, 0.9);
    for (const x of [-6, 17]) bin(b, x, 6.5);
  },
};

export const MEIER = {
  id: 'meier',
  name: 'Méier',
  npcs: [],
  sectors: [rua],
  spawn: { x: 1.8, y: S, z: 5.2, yaw: 0 },
  wake: { x: -4, y: S, z: 5.4, yaw: 0 },
  pois: [
    { id: 'onibus-lapa', type: 'portal', sector: 'meierRua', x: 0, y: S, z: 5.9,
      to: 'lapa', minutes: 40, label: 'Pegar o ônibus para a Lapa',
      text: 'O ônibus desce do subúrbio, cruza o Centro e te deixa na rua comercial da Lapa. Uns 40 minutos.',
      spot: { x: 26.5, y: S, z: 18.2, yaw: 0 } },
  ],
  pickups: [],
};
