import { S, building, bin, crate, trashBag } from '../props.js';

// Beco estreito de paralelepípedo entre prédios altos: liga a rua comercial à área de descanso.
export default {
  id: 'beco',
  name: 'Beco',
  area: [-41, -10, -38, 10],
  build(b) {
    b.box('cobble', -41, 0, -10, -38, S, 10);
    building(b, 'plasterY', -55, -10, -41, 10, 12, '+x', { door: false, winEvery: 4 });
    building(b, 'plasterB', -38, -40, -32, 10, 13, '-x', { door: false, winEvery: 4 });
    bin(b, -40.4, 6); bin(b, -40.4, 4.8);
    crate(b, -38.5, 0); crate(b, -38.6, -0.8); crate(b, -38.5, -0.4, S + 0.7, 0.55);
    b.box('iron', -41, 3.2, -3, -38, 3.25, -2.9, false);               // fio/varal atravessado
    trashBag(b, -38.4, 7.6); trashBag(b, -38.5, -5); trashBag(b, -40.7, -9, S, 0.9);   // 11.4
  },
};
