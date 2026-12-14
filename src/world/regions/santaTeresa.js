import { ST_NPCS } from '../../npc/index.js';
import { S, building, bench, lamp, tree, bin, crate, rail, busStop, planter, payphone, trashBag, dumpster, vendorCart, chair } from '../props.js';

// Região 3: Santa Teresa, inspirada no Largo do Guimarães (bonde, casarões, ladeiras de paralelepípedo, mirante).
// Fica acima da Lapa: chega-se a pé, subindo pela ladeira aberta no alto da escadaria.
// Etapa 10.2: lugar, água, assentos, itens. 10.3: Seu Tião, Neide e Damião, a missão da pochete e a varanda. Atividades na feirinha: 10.4.
// Props e prédios PROVISÓRIOS (caixas), como no resto do jogo.

export const BASE = 2.0;
const GROUND = -14;                         // chão da cidade lá embaixo (visto do mirante)                    // piso do largo e da feirinha
const LAD_STEPS = 15, LAD_RUN = 2, LAD_RISE = 0.15;      // degraus de x 20 a 50; o mirante começa em 50
export const MIRANTE_Y = BASE + LAD_STEPS * LAD_RISE;      // 4.25
const ESC_STEPS = 11, ESC_RUN = 1, ESC_RISE = (BASE - S) / ESC_STEPS;
const ladY = (x) => BASE + Math.max(0, Math.min(LAD_STEPS, Math.floor((x - 20) / LAD_RUN) + 1)) * LAD_RISE;

// Escadinhas que descem para a Lapa (onde se chega de lá)
const escadinha = {
  id: 'escadinha',
  name: 'Escadinhas',
  area: [-36, -3, -20, 3],
  build(b) {
    for (let i = 0; i < ESC_STEPS; i++) {
      b.box('cobble', -20 - ESC_RUN * (i + 1), 0, -3, -20 - ESC_RUN * i, BASE - ESC_RISE * (i + 1) + ESC_RISE, 3);
    }
    b.box('cobble', -36, 0, -3, -31, S, 3);                              // patamar de baixo
    building(b, 'plasterB', -36, -12, -20, -3, 10, '+z', { door: false });
    building(b, 'plasterY', -36, 3, -20, 12, 9, '-z', { door: false });
    building(b, 'brick', -44, -12, -36, 12, 10, '+x', { door: false });
    b.box('azulejo', -36.06, 1.4, -0.8, -36, 2.4, 0.8, false);           // placa de azulejo
    lamp(b, -33, 2.5);
  },
};

// Largo do Guimarães: paralelepípedo, trilhos e um bonde parado, chafariz, bancos, casarões com bar e armazém.
const largo = {
  id: 'largo',
  name: 'Largo do Guimarães',
  area: [-20, -12, 20, 12],
  build(b) {
    b.box('cobble', -20, 0, -12, 20, BASE, 12);
    for (const z of [-0.72, 0.72]) b.box('steel', -20, BASE, z - 0.04, 20, BASE + 0.02, z + 0.04, false);   // trilhos

    // Bonde parado (amarelo), com janelas e teto
    b.box('awningY', -11, BASE + 0.3, -1.3, -3, BASE + 2.6, 1.3);
    for (const s of [-1, 1]) b.box('glass', -10.6, BASE + 1.4, s * 1.3 - 0.03, -3.4, BASE + 2.3, s * 1.3 + 0.03, false);
    b.box('frame', -11.2, BASE + 2.6, -1.4, -2.8, BASE + 2.8, 1.4, false);
    for (const x of [-10, -4]) b.box('dark', x - 0.6, BASE, -1.1, x + 0.6, BASE + 0.3, 1.1, false);
    b.box('iron', -7.2, BASE + 2.8, -0.05, -6.8, BASE + 3.6, 0.05, false);                   // haste do bonde

    // Chafariz (ponto de água)
    b.box('concrete', 9.2, BASE, -7.8, 10.8, BASE + 0.6, -6.2);
    b.box('steel', 9.9, BASE + 0.6, -7.1, 10.1, BASE + 1.1, -6.9, false);

    building(b, 'plasterY', -20, -20, -8, -12, 8, '+z', { y0: BASE, shop: true, awning: 'awningG' });
    building(b, 'plasterB', -8, -20, 6, -12, 10, '+z', { y0: BASE });
    building(b, 'plasterG', 6, -20, 20, -12, 7, '+z', { y0: BASE, shop: true, awning: 'awningR' });

    for (const [x, z, ax] of [[-14, -9, true], [2, -9, true], [15, -2.5, false], [-16, 6, false]]) bench(b, x, z, ax, BASE);
    tree(b, -16, -4, BASE, 1.3);                          // mangueira
    tree(b, 15, 6, BASE, 1.1);
    for (const [x, z] of [[-18, 9], [0, -10.5], [18, -10.5], [6, 9]]) lamp(b, x, z, BASE);
    bin(b, -5, -10.6, BASE);
    // 11.4b: ponto do bonde coberto (também abriga da chuva), canteiro com árvore entre as ligações dos NPCs, orelhão.
    busStop(b, -7.5, 9.7, '-z', BASE);
    b.box('brick', -1.6, BASE, -5.6, -0.4, BASE + 0.45, -4.4);
    tree(b, -1, -5, BASE + 0.45, 1.0);
    payphone(b, -0.6, -8.2, BASE);
    planter(b, 11.6, -9.4, BASE); planter(b, 13.2, -9.4, BASE);
  },
};

// Rua da feirinha (ao sul do largo): três barracas, caixotes. Atividades na 10.4.
const feirinha = {
  id: 'feirinha',
  name: 'Feirinha',
  area: [-20, 12, 20, 24],
  build(b) {
    b.box('cobble', -20, 0, 12, 20, BASE, 24);
    const stalls = [[-12, 'awningR'], [-2, 'awningB'], [8, 'awningY']];
    for (const [x, aw] of stalls) {
      b.box('wood', x - 1.3, BASE, 19.6, x + 1.3, BASE + 0.9, 20.6);                  // banca
      for (const [px, pz] of [[x - 1.4, 19.4], [x + 1.4, 19.4], [x - 1.4, 21], [x + 1.4, 21]]) b.box('iron', px - 0.04, BASE, pz - 0.04, px + 0.04, BASE + 2.3, pz + 0.04);
      b.box(aw, x - 1.6, BASE + 2.3, 19.0, x + 1.6, BASE + 2.38, 21.4, false);        // toldo
      b.cover?.(x - 1.6, 19.0, x + 1.6, 21.4, BASE + 2.3);
      b.box('leaf', x - 1.1, BASE + 0.9, 19.8, x - 0.2, BASE + 1.05, 20.4, false);     // verduras
      b.box('awningY', x + 0.1, BASE + 0.9, 19.8, x + 1.0, BASE + 1.05, 20.4, false);  // frutas
      crate(b, x + 2.0, 20.8, BASE, 0.55); crate(b, x + 2.0, 20.8, BASE + 0.55, 0.55);
    }
    building(b, 'brick', -20, 24, -6, 32, 7, '-z', { y0: BASE, shop: true, awning: 'awningG' });
    building(b, 'plasterY', -6, 24, 8, 32, 9, '-z', { y0: BASE, shop: true, awning: 'awningY' });
    building(b, 'plasterB', 8, 24, 20, 32, 8, '-z', { y0: BASE });
    building(b, 'plasterG', -28, 12, -20, 32, 10, '+x', { door: false });
    building(b, 'brick', 20, 12, 28, 32, 10, '-x', { door: false });
    for (const x of [-16, 3, 16]) lamp(b, x, 22.8, BASE);
    bin(b, -17.5, 22.8, BASE);
    // 11.4b: fundo leste da feira, onde sobra o que não vendeu (a "xepa" do 11.5 vai ficar aqui): caixotes, sacos, contêiner, carrinho guardado.
    for (const [x, z] of [[15, 13.4], [16.1, 13.4]]) crate(b, x, z, BASE, 0.7);
    crate(b, 15.5, 13.4, BASE + 0.7, 0.6);
    vendorCart(b, 11.5, 15.2, false, BASE);
    dumpster(b, 18.8, 15.8, false, BASE);
    trashBag(b, 18.2, 13.6, BASE); trashBag(b, 18.7, 13.4, BASE, 0.8); trashBag(b, 13.6, 13.4, BASE, 0.9);
  },
};

// Ladeira de paralelepípedo subindo para o leste, entre casarões em degraus.
const ladeira = {
  id: 'ladeira',
  name: 'Ladeira',
  area: [20, -4, 50, 4],
  build(b) {
    for (let i = 0; i < LAD_STEPS; i++) b.box('cobble', 20 + LAD_RUN * i, 0, -4, 20 + LAD_RUN * (i + 1), BASE + LAD_RISE * (i + 1), 4);
    const rows = [[20, 30, 'plasterY', 'plasterG'], [30, 41, 'brick', 'plasterB'], [41, 52, 'plasterG', 'plasterY']];
    for (const [x0, x1, mn, ms] of rows) {
      const y0 = ladY(x0);
      b.box(mn, x0, 0, -12, x1, y0, -4); b.box(ms, x0, 0, 4, x1, y0, 12);         // alicerce até a ladeira
      building(b, mn, x0, -12, x1, -4, 8, '+z', { y0 });
      building(b, ms, x0, 4, x1, 12, 7, '-z', { y0 });
    }
    building(b, 'plasterB', 20, -20, 28, -12, 9, '+x', { y0: BASE, door: false });   // fecha a esquina do largo
    for (const x of [27, 39]) lamp(b, x, -3.6, ladY(x));
    // 11.4b: a ladeira é estreita: uma lixeira e um vaso, encostados no casario do lado sul (fora do caminho e da pochete)
    bin(b, 28.5, 3.4, ladY(28.5));
    planter(b, 42.5, 3.4, ladY(42.5));
  },
};

// Mirante no alto: parapeito sobre a cidade, banco, árvore, casarão antigo com varanda.
const mirante = {
  id: 'mirante',
  name: 'Mirante',
  area: [50, -12, 70, 12],
  build(b) {
    const Y = MIRANTE_Y;
    b.box('concrete', 50, GROUND, -12, 70, Y, 12);                     // muro de arrimo desce até o chão da cidade
    rail(b, 'brick', 69.7, -12, 70, 12, Y, 1.0);
    rail(b, 'brick', 62, 11.75, 70, 12, Y, 1.0);
    building(b, 'plasterG', 52, -20, 68, -12, 9, '+z', { y0: Y });                  // casarão antigo
    b.box('concreteS', 53, Y + 3.0, -12, 67, Y + 3.2, -9, false);                    // varanda
    b.cover?.(53, -12, 67, -9, Y + 3.0);                                               // 11.2b: seco na varanda
    for (const x of [53.3, 60, 66.7]) b.box('wood', x - 0.15, Y, -9.3, x + 0.15, Y + 3.0, -9);
    chair(b, 55, -10.4, '+z', Y);                                                     // cadeira do Seu Tião (varandaSent)
    building(b, 'plasterY', 52, 12, 62, 20, 7, '-z', { y0: Y });
    building(b, 'brick', 68, -20, 76, -12, 6, '-x', { y0: Y, door: false });
    bench(b, 66, 3, false, Y);
    // 11.4b: banco virado para a vista e vasos junto ao caminho do mirante (a ligação com a varanda fica livre)
    bench(b, 54.5, 3.6, true, Y);
    planter(b, 53.2, -3.2, Y); planter(b, 55.2, -3.2, Y);
    tree(b, 63, 8, Y, 1.0);
    lamp(b, 56, 10.5, Y); lamp(b, 68.5, -9, Y);
    // A cidade lá embaixo (só vista, sem colisão): quarteirões em grade, alturas variadas, mais altos ao longe.
    const mats = ['plasterY', 'plasterB', 'concreteS', 'plasterG', 'concrete', 'brick'];
    let k = 7;
    for (let gx = 0; gx < 6; gx++) for (let gz = -5; gz <= 5; gz++) {
      k = (k * 48271) % 2147483647;
      const x = 76 + gx * 9 + (k % 3), z = gz * 9 + ((k >> 3) % 4) - 2, w = 3 + (k % 3), h = 6 + (k % 11) + gx * 2.5;
      b.box(mats[k % mats.length], x - w, GROUND, z - w, x + w, GROUND + h, z + w, false);
    }
  },
};

export const SANTA_TERESA = {
  id: 'santaTeresa',
  name: 'Santa Teresa',
  npcs: ST_NPCS,
  groundY: GROUND,
  sectors: [largo, feirinha, ladeira, mirante, escadinha],
  spawn: { x: 0, y: BASE, z: 5, yaw: 0 },
  wake: { x: 60, y: MIRANTE_Y, z: -8, yaw: Math.PI },
  pois: [
    { id: 'chafariz-largo', type: 'agua', sector: 'largo', x: 10, y: BASE, z: -6.0 },
    { id: 'varanda-tiao', type: 'abrigo', sector: 'mirante', x: 57.5, y: MIRANTE_Y, z: -10.6 },   // precisa de licença (missão da pochete)
    // Atividades (etapa 10.4): ajudar na barraca da Neide; catar latinha/papelão. Regras em src/activities/activities.js.
    { id: 'banca-neide', type: 'atividade', act: 'feira', sector: 'feirinha', x: -3.9, y: BASE, z: 20.2, label: 'Ajudar na barraca da Neide' },
    { id: 'lixeira-largo', type: 'atividade', act: 'catar', sector: 'largo', x: -5, y: BASE, z: -10.6, label: 'Procurar latinhas',
      yields: { latinha: [0, 2], garrafa_vazia: [0, 1] }, cooldownH: 6,
      veil: 'Você revira a lixeira do largo com cuidado, separando o que presta.',
      rival: { npc: 'damiao', spots: ['lixo'], text: 'O Damião já está revirando essa lixeira. É o ganha-pão dele: melhor deixar.' } },
    { id: 'caixas-feira', type: 'atividade', act: 'catar', sector: 'feirinha', x: -17.5, y: BASE, z: 22.8, label: 'Juntar papelão da feira',
      yields: { papelao: [1, 2], latinha: [0, 1] }, cooldownH: 16, after: 14.5,
      early: 'A feira ainda está montada. As caixas vazias só vão para a calçada quando ela fechar, de tarde.',
      empty: 'O papelão bom da feira de hoje já foi. Amanhã tem mais.',
      veil: 'A feira fechou. Você desmonta as caixas vazias que ficaram na calçada e dobra o papelão.',
      rival: { npc: 'damiao', spots: ['feiraLixo'], text: 'O Damião está juntando o papelão da feira. Ele chegou primeiro.' } },
    { id: 'mirante-st', type: 'vista', sector: 'mirante', x: 68.8, y: MIRANTE_Y, z: 0 },
    { id: 'escadinha-lapa', type: 'portal', sector: 'escadinha', x: -34.5, y: S, z: 0,
      to: 'lapa', minutes: 12, mode: 'a_pe', label: 'Descer para a Lapa',
      text: 'Você desce as escadinhas e as ladeiras até o alto da escadaria da Lapa. Na descida, os joelhos reclamam.',
      spot: { x: 10.75, y: 6.95, z: -34.3, yaw: Math.PI } },
  ],
  // Itens coletáveis (PROVISÓRIOS: caixinhas coloridas). Comida pouca, materiais mais comuns.
  pickups: [
    { id: 'st-manga-1', item: 'manga', x: -15, y: BASE, z: -2.4, respawnH: 12, spots: [[-17.6, BASE, -2.6], [-14.4, BASE, -5.4]] },
    { id: 'st-garrafa-1', item: 'garrafa_vazia', x: 18.5, y: BASE, z: -11.3, respawnH: 8, spots: [[16.5, BASE, -10.8], [19, BASE, -6]] },
    { id: 'st-garrafa-2', item: 'garrafa_vazia', x: 65, y: MIRANTE_Y, z: 10.5, respawnH: 8, spots: [[57, MIRANTE_Y, 6], [66.8, MIRANTE_Y, -5]] },
    { id: 'st-papelao-1', item: 'papelao', x: 11.2, y: BASE, z: 22.4, respawnH: 3, spots: [[15.5, BASE, 22.9]], window: [14.5, 24] },
    { id: 'st-papelao-2', item: 'papelao', x: -9, y: BASE, z: 22.4, respawnH: 3, spots: [[-13.5, BASE, 22.6]], window: [14.5, 24] },
    { id: 'st-pano-1', item: 'pano', x: 64, y: MIRANTE_Y, z: -10.6, respawnH: 18 },
    // 11.4b: recicláveis junto do lixo novo (fundo da feira, ladeira, largo). Comida não muda: Santa Teresa já está abaixo do consumo.
    { id: 'st-papelao-3', item: 'papelao', x: 17, y: BASE, z: 14.2, respawnH: 8, spots: [[14.2, BASE, 16.6]] },
    { id: 'st-garrafa-3', item: 'garrafa_vazia', x: 13.2, y: BASE, z: 13.6, respawnH: 8, spots: [[9.5, BASE, 13.0]] },
    { id: 'st-garrafa-4', item: 'garrafa_vazia', x: 29.4, y: BASE + 0.15 * 5, z: 3.2, respawnH: 16, spots: [[37.4, BASE + 0.15 * 9, -3.2]] },
    { id: 'st-papelao-4', item: 'papelao', x: 12.4, y: BASE, z: -10.3, respawnH: 16, spots: [[-18, BASE, -10.6]] },
    // Da missão "A pochete da feira" (10.3): aparece uma vez só, no meio da ladeira.
    { id: 'st-pochete', item: 'pochete', x: 35.5, y: 3.2, z: 2.6, respawnH: 1e7 },
  ],
};
