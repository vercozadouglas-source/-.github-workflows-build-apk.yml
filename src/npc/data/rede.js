// Rede social e valores de cada pessoa (11.7 R1, docs/PLANO_11.7_11.8.md E1). Dados provisórios.
//  conhece: com quem fala (a fama de um fato chega por aqui, no dia seguinte). A relação vale nos dois sentidos.
//  rua: vive em situação de rua na região (fatos 'mesmoDia', como o furto da rua, chegam no mesmo dia).
//  valores: o que pesa para ela, de 0 a 2: honestidade, lealdade, discricao, bondade. Sem entrada: { honestidade: 1 }.
export const REDE = {
  cida:     { conhece: ['jorge', 'lucia', 'bia', 'rosangela', 'raimundo', 'anselmo'], valores: { honestidade: 2, lealdade: 1, bondade: 1 } },
  jorge:    { rua: true, conhece: ['cida', 'bia', 'tonico', 'catador', 'kelly', 'rosangela'], valores: { lealdade: 2, honestidade: 1 } },
  bia:      { rua: true, conhece: ['cida', 'jorge', 'kelly', 'tonico'], valores: { lealdade: 1, honestidade: 1, bondade: 1 } },
  kelly:    { rua: true, conhece: ['bia', 'jorge', 'rafa'], valores: { discricao: 2, honestidade: 1 } },
  catador:  { rua: true, conhece: ['jorge', 'tonico', 'rosangela'], valores: { lealdade: 1, honestidade: 1 } },
  tonico:   { rua: true, conhece: ['jorge', 'catador', 'bia'], valores: { lealdade: 2, honestidade: 1 } },
  rosangela:{ rua: true, conhece: ['cida', 'jorge', 'catador'], valores: { honestidade: 1, bondade: 1 } },
  lucia:    { conhece: ['cida', 'raimundo'], valores: { honestidade: 2 } },
  raimundo: { conhece: ['cida', 'lucia'], valores: { honestidade: 1, bondade: 1 } },
  anselmo:  { conhece: ['cida'], valores: { bondade: 2, honestidade: 0.5 } },
  rafa:     { conhece: ['kelly', 'lucia'], valores: { discricao: 1, lealdade: 1 } },
  neide:    { conhece: ['tiao', 'damiao'], valores: { honestidade: 2, bondade: 1 } },
  tiao:     { conhece: ['neide', 'damiao'], valores: { honestidade: 2, bondade: 1 } },
  damiao:   { rua: true, conhece: ['neide', 'tiao'], valores: { lealdade: 1, honestidade: 1 } },
};
