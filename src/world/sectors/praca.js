import { S, tree, bench, lamp, building, bin, planter, payphone, trashBag, posters, vendorCart } from '../props.js';

// Praça em pedra portuguesa de ondas, ao pé da escadaria. Bebedouro, bancos, árvores, banca.
export default {
  id: 'praca',
  name: 'Praça',
  area: [-32, -14, 38, 10],
  build(b) {
    b.box('pavement', -32, 0, -14, 38, S, 10);

    // Casario que fecha a praça ao norte (dos dois lados da escadaria)
    building(b, 'plasterY', -32, -40, -22, -14, 11, '+z');
    building(b, 'plasterG', -22, -40, -12, -14, 10, '+z');
    building(b, 'brick', 12, -40, 24, -14, 9.5, '+z');
    building(b, 'plasterB', 24, -40, 38, -14, 11, '+z');

    // Bebedouro (ponto de água)
    b.box('concrete', 7.8, S, -2.2, 8.2, S + 0.9, -1.8);
    b.box('steel', 7.6, S + 0.9, -2.4, 8.4, S + 1.0, -1.6);

    // Canteiro central com árvore
    b.box('brick', -10, S, -7, -6, S + 0.45, -3);
    tree(b, -8, -5, S + 0.45, 1.2);

    for (const [x, z] of [[-24, -8], [-20, 5], [20, -9], [26, 3], [31, -6], [-28, 0]]) tree(b, x, z);
    for (const [x, z, ax] of [[-8, -1.2, true], [-12, -5, false], [5, -6, true], [11, -6, true], [-22, 2, true], [22, 0, false]]) bench(b, x, z, ax);

    // Barraca de café e pão da Dona Cida (balcão, toldo e caixa térmica)
    b.box('wood', -15.5, S, 6.2, -12.5, S + 0.95, 6.9);
    b.box('awningR', -15.8, 2.3, 5.2, -12.2, 2.38, 7.2, false);
    b.cover?.(-15.8, 5.2, -12.2, 7.2, 2.3);                              // toldo da Dona Cida (11.2b)
    for (const [x, z] of [[-15.7, 5.3], [-12.3, 5.3], [-15.7, 7.1], [-12.3, 7.1]]) b.box('iron', x - 0.04, S, z - 0.04, x + 0.04, 2.3, z + 0.04);
    b.box('awningB', -15.2, S + 0.95, 6.3, -14.6, S + 1.3, 6.8, false);
    b.box('steel', -13.4, S + 0.95, 6.35, -13.1, S + 1.25, 6.65, false);

    // Banca de jornal (fechada)
    b.box('awningG', -18, S, -4, -15, S + 2.6, -1.5);
    b.box('awningG', -18.3, S + 2.6, -4.3, -14.7, S + 2.75, -1.2, false);

    // 11.4: lado leste (bancos, lixeira, árvore) e borda norte (orelhão, vasos, sacos na porta, cartazes)
    bench(b, 11, 4, true); bench(b, 15.5, 4, true); bin(b, 13.2, 5.6); tree(b, 13.2, 7.8, S, 0.9);
    // canto leste, junto do viaduto: carrinho de ambulante guardado, banco, árvore, lixeira
    vendorCart(b, 35.5, 1.5, false); bench(b, 34, -5, false); tree(b, 35.5, -10.5, S, 0.9); bin(b, 36.6, 6.5);
    trashBag(b, 36.4, 3.2, S, 0.8);
    payphone(b, -20, -12.4);
    planter(b, -28.4, -13.5); planter(b, -25.6, -13.5);
    trashBag(b, -15.6, -13.6); trashBag(b, -15, -13.4, S, 0.8);
    posters(b, '+z', -14, -21.2, S + 1.0, 3);

    for (const [x, z] of [[-26, 9.2], [-12, 9.2], [2, 9.2], [16, 9.2], [30, 9.2], [-4.2, -12.8], [4.2, -12.8], [-6, -9], [6, -9]]) lamp(b, x, z);
  },
};
