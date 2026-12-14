import { S, tree, bench, mattress, pallet, crate, lamp } from '../props.js';

// Área de descanso: pátio protegido no fim do beco, com marquise, bancos, paletes e colchonete.
export default {
  id: 'descanso',
  name: 'Área de descanso',
  area: [-55, -26, -38, -10],
  build(b) {
    b.box('concrete', -55, 0, -26, -38, S, -10);
    b.box('brick', -56, 0, -27, -38, 4.5, -26);                        // muro norte
    b.box('plasterG', -56, 0, -27, -55, 4.5, -10);                     // muro oeste

    // Marquise
    b.box('concreteS', -55, 3.1, -26, -42, 3.35, -21.5, false);
    b.cover?.(-55, -26, -42, -21.5, 3.1);                                // marquise (11.2b)
    for (const x of [-54.5, -48.5, -42.5]) b.box('concrete', x - 0.2, S, -21.9, x + 0.2, 3.1, -21.5);

    mattress(b, -52.5, -24.2, true);
    mattress(b, -46.5, -24.2, true);
    pallet(b, -50, -24.3); pallet(b, -50, -24.3, S + 0.14);
    crate(b, -43.5, -25.2); crate(b, -43.5, -24.4);
    bench(b, -47, -17, true);
    bench(b, -52, -14, false);
    tree(b, -43, -14, S, 1.1);
    for (const [x, z] of [[-54, -11.5], [-49.5, -11.5]]) b.box('brick', x - 0.4, S, z - 0.4, x + 0.4, S + 0.6, z + 0.4); // vasos
    for (const [x, z] of [[-54, -11.5], [-49.5, -11.5]]) b.box('leaf', x - 0.5, S + 0.6, z - 0.5, x + 0.5, S + 1.3, z + 0.5, false);
    lamp(b, -40, -24);
  },
};
