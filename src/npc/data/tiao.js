import { ST_NAV } from '../../world/regions/santaTeresaNav.js';

// Seu Tião: aposentado, foi motorneiro do bonde por trinta anos. Viúvo, mora no térreo do casarão do mirante
// e cuida das plantas que eram da esposa. Desconfiado no começo, generoso quando conhece. Conhece todo mundo em Santa Teresa.
export default {
  id: 'tiao',
  name: 'Seu Tião',
  gender: 'm',
  region: 'santaTeresa',
  nav: ST_NAV,
  portrait: 'assets/portraits/tiao.png',
  bio: 'Dirigiu o bonde de Santa Teresa por trinta anos. Hoje rega as plantas da varanda e lê o jornal no largo, todo dia, no mesmo banco.',
  look: { rig: 'procedural', skin: 0x7a4e34, top: 0xd9d2c0, legs: 0x5a5c66, extra: 0x5a5c66, hair: 0xc9c4bc, height: 1.68, hat: 'cabelo',
    // 11.9b: corpo procedural (retrato: cabelo branco curto, regata clara, suspensório); aposentado, um pouco curvado
    hairStyle: 'rente', sleeve: 'regata', suspenders: 0x3a2e26, collar: false, body: { shoulder: 0.96, chest: 0.98, waist: 1.05, hip: 1.0 }, shoe: 0x2a2420, stoop: 0.12 },
  trust0: 0,
  mult: { ofendeu: 1.2, cumprimentou: 1.3 },
  agenda: [
    { from: 6, to: 9, spot: 'varanda', act: 'regando as plantas da varanda', pose: 'em_pe' },
    { from: 9, to: 12, spot: 'bancoNO', act: 'lendo o jornal no banco do largo', pose: 'sentado' },
    { from: 12, to: 14, spot: 'casaTiao', act: 'almoçando em casa', hidden: true },
    { from: 14, to: 18, spots: ['mirBanco', 'bancoL'], every: 90, act: 'olhando o movimento', pose: 'sentado' },
    { from: 18, to: 21, spot: 'varandaSent', act: 'tomando a fresca na varanda', pose: 'sentado' },
    { from: 21, to: 6, spot: 'casaTiao', act: 'em casa', hidden: true },
  ],
  wants: { cafe: 6, pao: 3, manga: 3 },
  help: {
    amigo: { item: 'cafe', text: 'Passei um café agora há pouco. Toma, que café requentado é pecado.' },
    neutro: { item: null, text: 'Ajuda, ajuda… Água tem no chafariz, que é da cidade e é de todo mundo. O resto a gente vê quando se conhecer melhor.' },
    desconfiado: { item: null, text: 'Não, senhor. Depois daquilo, não.' },
  },
  lines: {
    greet: {
      amigo: ['Ô, meu amigo! Senta aí, que hoje eu tô de conversa.', 'Chegou quem faltava. O largo tá calmo hoje.'],
      neutro: ['Boa tarde.', 'Pois não? Tá procurando alguém?'],
      desconfiado: ['Hum. Diga.', 'Você de novo.'],
    },
    lembraOfensa: ['Ontem você foi malcriado comigo. Na minha idade a gente não esquece, a gente só finge.'],
    lembraAjuda: ['Olha só quem é. Gente direita a gente reconhece de longe.', 'Ainda tô pensando naquilo que você fez. Coisa rara hoje em dia.'],
    respCumprimento: {
      amigo: ['Bom dia! Dormiu bem? Eu não, o joelho não deixa.'],
      neutro: ['Bom dia. Dia bonito pro bonde, se ele andasse.'],
      desconfiado: ['…Dia.'],
    },
    dicas: [
      'Esse bonde aí parado eu dirigi muito. Trinta anos subindo e descendo essas ladeiras.',
      'O chafariz do largo tem água boa. Antigamente a gente lavava o bonde com ela.',
      'A Neide da feira chega antes do sol. Mulher trabalhadeira, criou o filho sozinha.',
      'O Damião, que cata latinha por aqui, era pedreiro. Levantou metade dessas lajes. A vida dá umas voltas.',
      'Do mirante dá pra ver a cidade inteira. De noite parece um presépio.',
      'Pra descer pra Lapa, as escadinhas do lado de lá do largo. Cuidado que escorrega quando chove.',
    ],
    jaAjudou: ['Hoje já foi, meu filho. Amanhã tem mais.'],
    obrigado: ['Ora, muito obrigado. Não precisava.', 'Que gentileza. Minha falecida ia gostar de você.'],
    semTroca: ['Eu não faço negócio, não. Sou aposentado.'],
    trocaFeita: ['Feito.'],
    ofendido: {
      amigo: ['Eu não esperava isso de você.'],
      neutro: ['Mais respeito com quem tem idade.'],
      desconfiado: ['É, eu já sabia.'],
    },
    tchau: ['Vai com Deus.', 'Aparece.'],
    notaEstado: {
      sede: 'Você tá com cara de sede. O chafariz tá ali, ó.',
      fome: 'Você tá magrinho. Comeu hoje?',
      energia: 'Você tá pregado. Senta um pouco, a ladeira cansa.',
    },
    dormindo: [],
    acordado: ['Hã? Que foi?'],
  },
};
