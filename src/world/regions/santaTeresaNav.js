import { createNavGraph } from '../navgraph.js';

// Grafo de caminhos de Santa Teresa (NPCs da etapa 10.3). Ligações retas conferidas contra o bonde, as barracas e os bancos.
// yaw = para onde o NPC olha ao chegar (0 = norte/-z, PI = sul/+z, PI/2 = oeste/-x, -PI/2 = leste/+x).
const NODES = {
  escBaixo:   { x: -32.5, z: -2.2, yaw: Math.PI / 2 },   // pé das escadinhas, encostado no muro (Damião dorme aqui)
  escTopo:    { x: -21, z: 0 },
  largoO:     { x: -14, z: 3 },
  bancoNO:    { x: -14, z: -9, yaw: Math.PI },           // banco do largo, olhando o bonde
  largoC:     { x: 0, z: 4 },
  bancoN:     { x: 2, z: -9, yaw: Math.PI },
  chafariz:   { x: 8.5, z: -5.4, yaw: -0.75 },
  lixo:       { x: -5, z: -9.4, yaw: 0 },                // lixeira do largo
  largoL:     { x: 17, z: 0 },
  bancoL:     { x: 15, z: -2.5, yaw: Math.PI / 2 },
  feiraN:     { x: 0, z: 13 },
  feiraO:     { x: -16, z: 16.5 },
  feiraLixo:  { x: -16.5, z: 21.5, yaw: 2.48 },
  feiraLado:  { x: 1, z: 18.5 },
  feiraFundo: { x: 1, z: 21.8 },
  barraca:    { x: -2, z: 21.0, yaw: 0 },                // atrás da banca do meio, encostada no balcão (Neide; dá para conversar pela frente)
  casaNeide:  { x: 3, z: 23.4 },
  ladeiraB:   { x: 22, z: 0 },
  ladeiraM:   { x: 35, z: 0, yaw: Math.PI / 2 },
  ladeiraT:   { x: 49, z: 0 },
  mirante:    { x: 60, z: 0 },
  mirBanco:   { x: 66, z: 3, yaw: -Math.PI / 2 },        // banco do mirante, olhando a cidade
  varanda:    { x: 59, z: -10.2, yaw: Math.PI },
  varandaSent:{ x: 55, z: -10.4, yaw: Math.PI },
  casaTiao:   { x: 60, z: -11.8 },
};

const EDGES = [
  ['escBaixo', 'escTopo'], ['escTopo', 'largoO'], ['largoO', 'bancoNO'], ['largoO', 'largoC'], ['largoC', 'bancoN'],
  ['largoC', 'chafariz'], ['largoC', 'lixo'], ['largoC', 'largoL'], ['largoL', 'bancoL'], ['largoC', 'feiraN'],
  ['feiraN', 'feiraO'], ['feiraO', 'feiraLixo'], ['feiraN', 'feiraLado'], ['feiraLado', 'feiraFundo'], ['feiraFundo', 'barraca'],
  ['feiraFundo', 'casaNeide'], ['largoL', 'ladeiraB'], ['ladeiraB', 'ladeiraM'], ['ladeiraM', 'ladeiraT'], ['ladeiraT', 'mirante'],
  ['mirante', 'mirBanco'], ['mirante', 'varanda'], ['varanda', 'varandaSent'], ['varanda', 'casaTiao'],
];

export const ST_NAV = createNavGraph(NODES, EDGES);
