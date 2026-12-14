import { S, building, rail, lamp, bench, planter, trashBag, bin } from '../props.js';

// Escadaria de azulejo (inspirada nas escadarias da Lapa): sobe da praça ao patamar do casario.
// Dois lances de 20 degraus (17 x 32 cm) com patamar intermediário; mirantes laterais com parapeito.
export const RISE = 0.17, RUN = 0.32, STEPS = 20;
const Z0 = -14;                                      // pé da escada (borda norte da praça)
const MID = S + RISE * STEPS;                        // 3.55 m
const Z1 = Z0 - RUN * STEPS;                         // -20.4
const Z2 = Z1 - 3;                                   // -23.4 (fim do patamar intermediário)
export const TOP = MID + RISE * STEPS;               // 6.95 m
const Z3 = Z2 - RUN * STEPS;                         // -29.8

export default {
  id: 'escadaria',
  name: 'Escadaria',
  area: [-12, -40, 12, -14],
  build(b) {
    for (let i = 0; i < STEPS; i++) {
      b.box('azulejo', -3, 0, Z0 - RUN * (i + 1), 3, S + RISE * (i + 1), Z0 - RUN * i);
      b.box('azulejo', -3, 0, Z2 - RUN * (i + 1), 3, MID + RISE * (i + 1), Z2 - RUN * i);
    }
    b.box('azulejo', -3, 0, Z2, 3, MID, Z1);         // patamar intermediário

    // Blocos laterais (muros de arrimo) com topo caminhável: mirantes sobre a praça
    for (const s of [-1, 1]) {
      const xa = 3 * s, xb = 12 * s;
      b.box(s < 0 ? 'plasterB' : 'plasterY', xa, 0, Z3, xb, TOP, Z0);
      b.box('concrete', xa, TOP, Z3, xb, TOP + 0.02, Z0);              // piso do mirante
      b.box('azulejo', xa, 0, Z3, xa + 0.04 * s, TOP, Z0, false);      // revestimento ao lado da escada
      rail(b, 'brick', xa, Z0 - 0.25, xb, Z0, TOP, 1.0);               // parapeito sobre a praça
      rail(b, 'brick', xa, Z3, xa + 0.25 * s, Z0, TOP, 1.0);           // parapeito sobre a escada
      lamp(b, 7.5 * s, Z0 - 1, TOP);
    }

    // Patamar superior e casario do alto
    b.box('concrete', -12, 0, -40, 12, TOP, Z3);
    building(b, 'plasterG', -12, -40, -4, -35, 7, '+z', { y0: TOP });
    building(b, 'brick', -4, -40, 4, -35, 6, '+z', { y0: TOP });
    building(b, 'plasterB', 4, -40, 9.5, -35, 7.5, '+z', { y0: TOP });
    // Ladeira estreita que sobe para Santa Teresa (portal em regions/lapa.js)
    for (let i = 0; i < 6; i++) b.box('cobble', 9.5, 0, -35 - 0.75 * (i + 1), 12, TOP + RISE * (i + 1), -35 - 0.75 * i);
    building(b, 'plasterY', 9.5, -44, 12.5, -39.5, 6, '+z', { y0: TOP + RISE * 6, door: false });
    b.box('plasterG', 12, TOP, -40, 12.6, TOP + 5, -35);                                    // muro do lado leste da ladeira
    b.box('azulejo', 10.3, TOP + RISE * 6 + 1.4, -39.56, 11.2, TOP + RISE * 6 + 2.0, -39.5, false);   // placa de azulejo
    lamp(b, 0, -33, TOP);

    // 11.4: patamar de cima vira lugar de parar (banco, vasos na porta, lixo das casas) e mirante oeste com banco
    bench(b, -9, -32.4, true, TOP);
    planter(b, -9.6, -34.5, TOP); planter(b, -6.4, -34.5, TOP);
    trashBag(b, -5, -34.6, TOP); trashBag(b, -4.6, -34.2, TOP, 0.8);
    bin(b, -3.4, -34.5, TOP);
    bench(b, -10.5, -22, false, TOP + 0.02);
    planter(b, -11.4, -15.6, TOP + 0.02);
  },
};
