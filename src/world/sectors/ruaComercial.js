import { S, building, barTable, bin, lamp, busStop, posters, crate, cardboard, trashBag } from '../props.js';

// Rua comercial: asfalto (y = 0), calçada sul, lojas com toldos. Atravessa por baixo do viaduto.
export default {
  id: 'ruaComercial',
  name: 'Rua comercial',
  area: [-45, 10, 38, 30],
  build(b) {
    b.box('asphalt', -45, -0.05, 10, 50, 0, 18);
    b.box('concrete', -45, 0, 18, 50, S, 21);                          // calçada sul (meio-fio 15 cm)
    for (let i = 0; i < 6; i++) b.box('white', -1.5 + i * 0.6, 0, 10.6, -1.2 + i * 0.6, 0.01, 17.4); // faixa

    const shops = [
      [-45, -33, 'plasterG', 8, 'awningR'], [-33, -21, 'plasterY', 9.5, 'awningG'],
      [-21, -9, 'brick', 7, 'awningY'], [-9, 3, 'plasterB', 10, 'awningR'],
      [3, 15, 'plasterY', 8, 'awningB'], [15, 27, 'plasterG', 9, 'awningY'], [27, 38, 'brick', 7.5, 'awningG'],
    ];
    for (const [x0, x1, mat, h, aw] of shops) building(b, mat, x0, 21, x1, 29, h, '-z', { shop: true, awning: aw });

    // Mesas de bar na calçada
    for (const x of [-27, -24.5, 9, 11.5]) barTable(b, x, 19.6);
    for (const x of [-38, -14, 20, 34]) bin(b, x, 18.6);
    for (const x of [-40, -26, -12, 2, 16, 30]) lamp(b, x, 18.4);

    // 11.4: cartazes entre as lojas, caixotes e papelão na porta, sacos junto das lixeiras (calçada com 1,9 m livres)
    for (const u of [-33, -9, 15, 27]) posters(b, '-z', 21, u - 0.9, S + 1.0, 3);
    crate(b, -31.8, 20.5, S, 0.55); crate(b, -31.75, 20.5, S + 0.55, 0.45);
    cardboard(b, 13.8, 20.4);
    trashBag(b, -13.3, 18.5); trashBag(b, 19.3, 18.5); trashBag(b, 19.8, 18.7, S, 0.8);

    // Ponto de ônibus para o Méier (portal da região, ver regions/lapa.js)
    busStop(b, 26.5, 19.5, '-z');

    // Fim da rua a oeste
    building(b, 'brick', -56, 10, -45, 36, 9, '+x', { door: false });
  },
};
