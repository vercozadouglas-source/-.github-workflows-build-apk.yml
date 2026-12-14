import { ST_NAV } from '../../world/regions/santaTeresaNav.js';

// Damião: vive nas ruas de Santa Teresa há dois anos. Era pedreiro; perdeu o trabalho depois de machucar o ombro.
// Cata latinha e papelão para vender, junta dinheiro para tirar os documentos de novo. Calado, observador, leal.
export default {
  id: 'damiao',
  name: 'Damião',
  gender: 'm',
  region: 'santaTeresa',
  nav: ST_NAV,
  portrait: 'assets/portraits/damiao.png',
  bio: 'Era pedreiro e levantou muita laje por aqui. Depois do ombro machucado, perdeu o serviço. Hoje cata latinha e papelão e junta cada moeda para tirar os documentos de novo.',
  look: { rig: 'procedural', skin: 0x6e4630, top: 0x4a5878, legs: 0x5a4632, extra: 0x4a5878, hair: 0x4a5878, height: 1.74, hat: 'capuz',
    // 11.9b: corpo procedural (retrato: moletom azul-acinzentado de capuz levantado, barba, alça no ombro); ex-pedreiro de ombro machucado
    hoodColor: 0x4a5878, hairStyle: 'nenhum', beard: true, beardColor: 0x231812, collar: false, bag: true,
    body: { shoulder: 0.97, chest: 0.97, waist: 0.95 }, shoe: 0x3a3a3a, stiffArm: 'R' },
  trust0: -5,
  mult: { ofendeu: 1.5, ajudou: 1.2, deu_item: 1.2 },
  agenda: [
    { from: 22, to: 6, spot: 'escBaixo', act: 'dormindo nas escadinhas', pose: 'deitado' },
    { from: 6, to: 11, spots: ['lixo', 'chafariz', 'feiraLixo'], every: 60, act: 'catando latinha e papelão', pose: 'em_pe' },
    { from: 11, to: 13, spot: 'bancoL', act: 'descansando no banco do largo', pose: 'sentado' },
    { from: 13, to: 18, spots: ['ladeiraM', 'ladeiraT'], every: 60, act: 'catando latinha pela ladeira', pose: 'em_pe' },
    { from: 18, to: 22, spot: 'bancoN', act: 'sentado no largo, vendo o movimento', pose: 'sentado' },
  ],
  wants: { garrafa_agua: 6, pao: 6, manga: 4, marmita: 8 },
  trades: [
    { give: { garrafa_vazia: 3 }, get: { pao: 1 }, amigo: { garrafa_vazia: 2 } },
    { give: { latinha: 4 }, get: { pao: 1 }, amigo: { latinha: 3 } },            // etapa 10.4
  ],
  tradeMin: 'neutro',
  help: {
    amigo: { item: 'garrafa_agua', text: 'Enchi no chafariz agora. Fica com essa, eu encho outra.' },
    neutro: { item: null, text: 'Não tenho muito, não. Mas garrafa vazia eu junto: três garrafas, eu arrumo um pão. Latinha também: quatro, um pão.' },
    desconfiado: { item: null, text: 'Não.' },
  },
  lines: {
    greet: {
      amigo: ['E aí, parceiro. Sobreviveu a mais um dia?', 'Fala, meu chapa. Senta aí.'],
      neutro: ['…E aí.', 'Precisa de alguma coisa?'],
      desconfiado: ['Tô na minha.', 'Fala logo.'],
    },
    lembraOfensa: ['Ontem você me tratou mal. Eu tô acostumado, mas não quer dizer que eu goste.'],
    lembraAjuda: ['Você é dos bons. Pouca gente olha na cara da gente.', 'Aquilo que você fez… valeu mesmo.'],
    respCumprimento: {
      amigo: ['Bom dia, parceiro. O sol tá de rachar.'],
      neutro: ['Dia.'],
      desconfiado: ['Hum.'],
    },
    dicas: [
      'Garrafa PET e latinha a gente junta e vende. Papelão também, mas pesa e paga pouco.',
      'De noite eu durmo nas escadinhas. É escuro, mas ninguém incomoda.',
      'O Seu Tião é gente fina. Uma vez me deixou dormir na varanda dele numa chuvarada.',
      'Na feira, depois do almoço, a Neide separa o que não vende mais. Quem chega na hora leva.',
      'Quando a feira fecha, as caixas vão pra calçada. Dá um papelão bom. Mas não mexe na lixeira que eu tô revirando, combinado?',
      'Eu tô juntando pra tirar meus documentos de novo. Sem documento você não existe, sabia?',
    ],
    jaAjudou: ['Hoje não tenho mais nada, parceiro.'],
    obrigado: ['Valeu, de coração.', 'Isso vai me segurar hoje. Obrigado.'],
    semTroca: ['Agora não.'],
    trocaFeita: ['Fechou.'],
    semEstoque: 'Hoje não. Um por dia, que pão também me custa.',
    ofendido: {
      amigo: ['Pensei que você era diferente.'],
      neutro: ['Tá bom. Segue teu caminho.'],
      desconfiado: ['Sabia.'],
    },
    tchau: ['Valeu.', 'Fica na paz.'],
    notaEstado: {
      sede: 'Bebe água, parceiro. Desidratação derruba a gente rapidinho.',
      fome: 'Tá com fome? Na feira, depois do almoço, às vezes sobra alguma coisa.',
      energia: 'Você tá acabado. Dorme um pouco, eu fico de olho.',
    },
    dormindo: ['O Damião está dormindo, encolhido contra o muro.'],
    acordado: ['Hã?! Ah… é você. Que susto.'],
  },
};
