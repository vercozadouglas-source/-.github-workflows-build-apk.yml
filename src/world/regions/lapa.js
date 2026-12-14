import escadaria from '../sectors/escadaria.js';
import praca from '../sectors/praca.js';
import ruaComercial from '../sectors/ruaComercial.js';
import viaduto from '../sectors/viaduto.js';
import beco from '../sectors/beco.js';
import descanso from '../sectors/descanso.js';
import { LAPA_NPCS } from '../../npc/index.js';

// Região inicial "Lapa" (~110 x 80 m). Cada setor monta o próprio grupo de malhas e colisores;
// novas regiões seguem o mesmo formato (lista de setores + ambiente + ponto inicial).
export const LAPA = {
  id: 'lapa',
  name: 'Lapa',
  npcs: LAPA_NPCS,
  // Onde a pessoa acorda depois de desmaiar nesta região (área de descanso, de frente para a marquise).
  wake: { x: -47, y: 0.15, z: -19.5, yaw: 0 },
  sectors: [praca, escadaria, ruaComercial, viaduto, beco, descanso],
  spawn: { x: 0, y: 0.15, z: 2, yaw: 0 },
  // Pontos de interesse fixos (os bancos se registram sozinhos ao serem construídos)
  pois: [
    { id: 'bebedouro-praca', type: 'agua', sector: 'praca', x: 8, y: 0.15, z: -2 },
    { id: 'abrigo-zinco', type: 'abrigo', sector: 'viaduto', x: 46.4, y: 0.15, z: -8 },
    { id: 'marquise-2', type: 'descanso', sector: 'descanso', x: -46.5, y: 0.15, z: -24.2 },
    { id: 'mirante-leste', type: 'vista', sector: 'escadaria', x: 7.5, y: 6.97, z: -15 },
    { id: 'mirante-oeste', type: 'vista', sector: 'escadaria', x: -7.5, y: 6.97, z: -15 },
    // Atividades (etapa 10.4): catar latinha nas lixeiras. De manhã, depois da noite dos bares, rende mais.
    { id: 'lixeira-beco', type: 'atividade', act: 'catar', sector: 'beco', x: -40.2, y: 0.15, z: 5.4, label: 'Procurar latinhas',
      yields: { latinha: [0, 2], garrafa_vazia: [0, 1] }, morningBonus: 1, cooldownH: 6,
      veil: 'Você revira as lixeiras do beco. Cheiro forte, mas tem latinha.' },
    { id: 'lixeira-rua', type: 'atividade', act: 'catar', sector: 'ruaComercial', x: -14, y: 0.15, z: 18.6, label: 'Procurar latinhas',
      yields: { latinha: [1, 2] }, morningBonus: 2, cooldownH: 6,
      veil: 'Você passa pela lixeira da calçada dos bares. A noite da Lapa deixa latinha para todo lado.' },
    // Ladeira no alto da escadaria: sobe a pé para Santa Teresa (região 3, etapa 10.2).
    { id: 'ladeira-santa-teresa', type: 'portal', sector: 'escadaria', x: 10.75, y: 7.97, z: -38.9,
      to: 'santaTeresa', minutes: 15, mode: 'a_pe', label: 'Subir para Santa Teresa',
      text: 'Você sobe a ladeira de paralelepípedo, entre casarões e muros cheios de plantas, até o Largo do Guimarães. Subida puxada.',
      spot: { x: -31.5, y: 0.15, z: 0, yaw: -Math.PI / 2 } },
    // Ponto de ônibus na rua comercial: leva ao Méier (região 2). Passagem ainda sem custo (PROVISÓRIO, ver etapa 10.2).
    { id: 'onibus-meier', type: 'portal', sector: 'ruaComercial', x: 26.5, y: 0.15, z: 19.5,
      to: 'meier', minutes: 40, label: 'Pegar o ônibus para o Méier',
      text: 'O ônibus sobe pela Mem de Sá, pega a Presidente Vargas e segue para o subúrbio. Uns 40 minutos sacolejando.',
      spot: { x: 1.8, y: 0.15, z: 5.2, yaw: 0 } },
    // 11.5: ferro-velho. Compra latinha, garrafa PET e papelão das 8h às 17h, com limite por dia (src/economy/config.js).
    { id: 'ferro-velho', type: 'venda', sector: 'viaduto', x: 46.4, y: 0.15, z: 33.1 },
    // 11.4: cantos de outras pessoas sob o viaduto. Olhar, não mexer.
    { id: 'moradia-viaduto-1', type: 'alheio', sector: 'viaduto', x: 47.4, y: 0.15, z: 1.5,
      text: 'Colchão arrumado, sacola amarrada, um radinho em cima do caixote. Alguém mora aqui e não está agora. Você deixa tudo como está.' },
    // 11.7a V1: o vão da Kelly, atrás da caçamba (PROVISÓRIO: só olhar; dormir ali entra na V3, com o convite dela).
    { id: 'vao-colchao', type: 'alheio', sector: 'viaduto', x: 41.9, y: 0.15, z: -43.7,
      text: 'Um colchão limpo, um lençol dobrado, uma garrafa térmica no caixote e roupa no varal. É um cantinho arrumado com capricho: alguém mora aqui, e não está agora. Você deixa tudo como está.' },
    // 11.7a V3: o canto do hóspede (papelão no chão, ao lado do colchão). Dormir exige o convite da Kelly (src/missions/vao.js).
    { id: 'vao-kelly', type: 'abrigo', sector: 'viaduto', x: 43.5, y: 0.15, z: -44.5 },
    { id: 'moradia-viaduto-2', type: 'alheio', sector: 'viaduto', x: 41, y: 0.15, z: -29.5,
      text: 'Roupa secando no varal entre os pilares, papelão dobrado com cuidado. É a casa de alguém.' },
  ],
  // Itens coletáveis (PROVISÓRIOS: caixinhas coloridas). respawnH = horas de jogo até reaparecer.
  // 11.4: comida mais rara (≈ 126 de fome/dia no chão, 1,5× o consumo; era ≈ 261) e mais recicláveis (≈ 42/dia; eram 26).
  pickups: [
    { id: 'manga-1', item: 'manga', x: -5.5, y: 0.15, z: -4.2, respawnH: 20, spots: [[-5.4, 0.15, -6.2], [-6.5, 0.15, -7.6]] },
    { id: 'manga-2', item: 'manga', x: -10.5, y: 0.15, z: -6.4, respawnH: 20, spots: [[-10.6, 0.15, -4.0], [-9.5, 0.15, -7.6]] },
    { id: 'manga-3', item: 'manga', x: -7.2, y: 0.15, z: -2.5, respawnH: 24, spots: [[-8.8, 0.15, -2.4], [-5.6, 0.15, -2.6]] },
    { id: 'garrafa-1', item: 'garrafa_vazia', x: -37.2, y: 0.15, z: 18.9, respawnH: 2, spots: [[-20.5, 0.15, 18.6], [-6, 0.15, 18.5]], window: [5, 11] },
    { id: 'garrafa-2', item: 'garrafa_vazia', x: 42.3, y: 0.15, z: -21, respawnH: 6, spots: [[44.8, 0.15, -24], [41.2, 0.15, -4.5]] },
    { id: 'pao-1', item: 'pao', x: -47, y: 0.63, z: -17, respawnH: 24 },
    { id: 'feijao-1', item: 'lata_feijao', x: -43.5, y: 0.85, z: -24.4, respawnH: 24 },
    { id: 'papelao-1', item: 'papelao', x: 20.5, y: 0.15, z: 20.3, respawnH: 4, spots: [[23.5, 0.15, 20.4]] },
    { id: 'papelao-2', item: 'papelao', x: -30.5, y: 0.15, z: 20.3, respawnH: 4, spots: [[-34.5, 0.15, 20.4]] },
    { id: 'papelao-3', item: 'papelao', x: 41.5, y: 0.15, z: -19.5, respawnH: 4, spots: [[46.5, 0.15, -16.5], [40.6, 0.15, -11.5]] },
    { id: 'pano-1', item: 'pano', x: -38.6, y: 0.85, z: -0.8, respawnH: 12 },
    // 11.4: recicláveis junto do lixo novo
    { id: 'garrafa-3', item: 'garrafa_vazia', x: 47.6, y: 0.15, z: -38.6, respawnH: 6, spots: [[40.4, 0.15, -37.5], [48.6, 0.15, -36.5]] },
    { id: 'papelao-4', item: 'papelao', x: 40.3, y: 0.15, z: 30.2, respawnH: 6, spots: [[42.8, 0.15, 31.2]] },
    { id: 'garrafa-4', item: 'garrafa_vazia', x: 12.3, y: 0.15, z: 5.8, respawnH: 8, spots: [[17.2, 0.15, 5.4], [9.6, 0.15, 6.5]] },
    { id: 'garrafa-5', item: 'garrafa_vazia', x: -2.6, y: 6.95, z: -33.6, respawnH: 12, spots: [[2.5, 6.95, -33.8], [-10.8, 6.97, -27]] },
    { id: 'papelao-5', item: 'papelao', x: 12.9, y: 0.15, z: 20.5, respawnH: 8, spots: [[6.5, 0.15, 20.4]] },
    // Só aparece quando o evento da marmita acontece (src/events/events.js).
    { id: 'marmita-1', item: 'marmita', x: -8, y: 0.63, z: -1.2, respawnH: 100000 },
    { id: 'curativo-1', item: 'curativo', x: 22, y: 0.63, z: 0.6, respawnH: 24 },
  ],
};
