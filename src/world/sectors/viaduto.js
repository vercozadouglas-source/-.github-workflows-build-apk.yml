import { S, crate, cardboard, mattress, lamp, belongings, clothesline, posters, poster, skip, dumpster, catadorCart, trashBag, pallet, scrapStand } from '../props.js';

// Trecho sob o viaduto: tabuleiro de concreto sobre pilares, cruzando a rua comercial.
// Embaixo: barraco de zinco (abrigo), caixotes, papelão.
export default {
  id: 'viaduto',
  name: 'Sob o viaduto',
  area: [38, -41, 50, 36],
  build(b) {
    b.box('concreteS', 38, 0, -41, 50, S, 10);
    b.box('concreteS', 38, 0, 21, 50, S, 35);

    b.box('concreteS', 37.5, 7, -41, 50.5, 8.3, 36, false);           // tabuleiro
    b.cover?.(37.5, -41, 50.5, 36, 7);                                    // embaixo do viaduto não chove (11.2b)
    b.box('concreteS', 37.5, 8.3, -41, 37.8, 9.3, 36, false);         // guarda-corpo
    b.box('concreteS', 50.2, 8.3, -41, 50.5, 9.3, 36, false);
    for (const z of [-34, -26, -18, -10, -2, 6, 22, 30]) {
      for (const x of [39.5, 48.5]) {
        b.box('concrete', x - 0.55, 0, z - 0.55, x + 0.55, 7, z + 0.55);
      }
    }

    // Limites
    b.box('concrete', 50, 0, -41, 51, 5, 36);
    b.box('concrete', 38, 0, -42, 51, 7, -41);
    b.box('concrete', 38, 0, 35, 51, 7, 36);
    b.box('concrete', 37, 0, 29, 38, 5, 36);                           // atrás das lojas

    // Barraco de zinco (abrigo)
    b.box('metal', 44, S, -10, 48, S + 2.4, -9.85);
    b.box('metal', 44, S, -6.15, 48, S + 2.4, -6);
    b.box('metal', 47.85, S, -10, 48, S + 2.4, -6);
    b.box('metal', 44, S, -10, 44.15, S + 2.4, -8.8);                // porta aberta a oeste
    b.box('metal', 43.8, S + 2.4, -10.2, 48.2, S + 2.5, -5.8, false); // telhado
    mattress(b, 46.6, -8, false);
    cardboard(b, 45, -9.2);

    for (const [x, z] of [[41.5, -13], [42.2, -13.4], [46, -20]]) crate(b, x, z);
    crate(b, 41.8, -13.2, S + 0.7, 0.6);
    cardboard(b, 41, -22);
    cardboard(b, 47, 26);
    mattress(b, 45.5, 28, true);
    lamp(b, 44, -30);

    // 11.4: quem mais vive aqui. Dois cantos arrumados de outras pessoas (pontos 'alheio' em regions/lapa.js).
    belongings(b, 47.4, 1.5, false);
    clothesline(b, 48.5, -1.45, 48.5, 5.45, S + 1.95);
    belongings(b, 41, -29.5, true);
    clothesline(b, 39.5, -33.45, 39.5, -26.55, S + 1.95);
    // Lambe-lambes no muro leste e nos pilares (marcos para se orientar sob o viaduto)
    posters(b, '-x', 50, -16, S + 1.1, 4);
    posters(b, '-x', 50, 12.6, S + 1.2, 4);
    for (const [z, m] of [[-18, 'posterB'], [-2, 'posterA'], [22, 'posterC']]) poster(b, m, '+x', 40.05, z, S + 1.3);
    // Ponta norte: caçamba de entulho fecha o corredor
    skip(b, 44.5, -38.6, true);
    trashBag(b, 41.5, -39.5); trashBag(b, 41, -38.8, S, 0.8); trashBag(b, 47.4, -39.6);
    // Ponta sul: contêiner do comércio, carrinho de catador, sacos
    dumpster(b, 39.2, 32.6, false);
    catadorCart(b, 41.6, 33.6, true);
    pallet(b, 41, 31.2);
    trashBag(b, 40.3, 31.6, S + 0.14); trashBag(b, 38.5, 34.4, S, 0.9);
    // 11.5: ferro-velho encostado no muro do fundo (ponto 'venda' em regions/lapa.js)
    scrapStand(b, 46.4, 34.2);
  },
};
