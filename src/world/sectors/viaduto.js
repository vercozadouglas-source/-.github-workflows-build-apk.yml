import { S, crate, cardboard, mattress, lamp } from '../props.js';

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
  },
};
