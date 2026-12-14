import { ST_NAV } from '../../world/regions/santaTeresaNav.js';

// Neide: feirante, vende frutas e verduras na feirinha do largo. Direta, bem-humorada, sempre com pressa.
// Criou o filho sozinha; trabalha de madrugada até o começo da tarde.
export default {
  id: 'neide',
  name: 'Neide',
  gender: 'f',
  region: 'santaTeresa',
  nav: ST_NAV,
  portrait: 'assets/portraits/neide.png',
  bio: 'Vende frutas e verduras na feirinha há doze anos. Acorda às quatro, monta a banca sozinha e ainda acha tempo de rir de tudo.',
  look: { rig: 'procedural', skin: 0x7a4a30, top: 0x3a3a3a, legs: 0x3f5f9a, extra: 0x3a3a3a, hair: 0x1f1410, height: 1.62, hat: 'cabelo',
    // 11.9b: corpo procedural (retrato: cabelo escuro preso, regata cinza-escura, alça no ombro); feirante, avental verde
    hairStyle: 'preso', sleeve: 'regata', collar: false, apron: 0x5a8a4a, bag: 'tiracolo', bagColor: 0x6a4a34, strapColor: 0x4a3426,
    body: { shoulder: 0.95, chest: 1.06, waist: 0.94, hip: 1.08 }, shoe: 0x3a3a3a },
  trust0: 5,
  mult: { negociou: 1.2 },
  agenda: [
    { from: 6.5, to: 13, spot: 'barraca', act: 'vendendo frutas e verduras', pose: 'em_pe' },
    { from: 13, to: 14.5, spots: ['feiraFundo', 'barraca'], every: 30, act: 'desmontando a barraca', pose: 'em_pe' },
    { from: 14.5, to: 6.5, spot: 'casaNeide', act: 'em casa', hidden: true },
  ],
  wants: { papelao: 3, garrafa_vazia: 2, pano: 3 },
  trades: [
    { give: { papelao: 2 }, get: { manga: 1 }, amigo: { papelao: 1 } },
  ],
  tradeMin: 'neutro',
  help: {
    amigo: { item: 'manga', text: 'Toma uma manga, que hoje a freguesia tá fraca e fruta não espera.' },
    neutro: { item: null, text: 'Dar eu não posso, que isso aqui é o meu sustento. Mas papelão eu sempre preciso, pra forrar as caixas: dois papelões, uma manga.' },
    desconfiado: { item: null, text: 'Hoje não, querido.' },
  },
  lines: {
    caps: ['Meu filho, eu te vejo chegando mais magro, mais agitado. Se for o pó, tem o CAPS AD, de graça, atendem sem perguntar demais. Eu já levei uma sobrinha. Pensa nisso, por mim.'],
    greet: {
      amigo: ['Olha meu freguês preferido! Que não compra nada, mas é o preferido.', 'Chegou! Me ajuda a espantar essa mosca aqui.'],
      neutro: ['Bom dia! Manga, banana, aipim… vai querer alguma coisa?', 'Fala, querido. Tô na correria.'],
      desconfiado: ['Hum. O que é?', 'Se for pra atrapalhar, segue.'],
    },
    lembraOfensa: ['Ontem você foi grosso comigo na frente da freguesia. Não gostei, não.'],
    lembraAjuda: ['Ô, meu anjo! Você de novo. Aquilo que você fez eu não esqueço.', 'Contei pra todo mundo do que você fez. Gente boa existe, sim.'],
    respCumprimento: {
      amigo: ['Bom dia, bom dia! Hoje a manga tá doce que nem mel.'],
      neutro: ['Bom dia.'],
      desconfiado: ['Dia.'],
    },
    dicas: [
      'A feira começa cedinho e acaba depois do almoço. O que sobra machucado vai pro lixo, uma pena.',
      'Papelão eu uso pra forrar as caixas. Se achar, me traz que eu troco.',
      'Gente de confiança eu sempre preciso na barraca: de manhã pra vender, depois da uma pra desmontar. Pago em fruta, que é o que eu tenho.',
      'O Seu Tião sabe a vida de todo mundo aqui. Ele é rabugento, mas tem coração mole.',
      'O Damião me ajuda a carregar caixa às vezes. Trabalhador, aquele.',
      'Lá na Lapa tem mais movimento, mas aqui em cima a gente se conhece pelo nome.',
    ],
    jaAjudou: ['Hoje já dei o que dava, querido.'],
    obrigado: ['Ah, obrigada! Isso me ajuda.', 'Que gentileza. Volta amanhã que eu separo alguma coisa.'],
    semTroca: ['Hoje não tô trocando, a banca tá vazia.'],
    trocaFeita: ['Fechado! Escolhe a mais bonita.'],
    semEstoque: 'Por hoje já troquei, querido. Papelão eu preciso, mas fruta não dá pra dar toda.',
    vende: 'Manga a um e cinquenta. Tá doce que é uma beleza.',
    vendeu: 'Leva, que tá no ponto.',
    ofendido: {
      amigo: ['Logo você? Fiquei chateada.'],
      neutro: ['Ô, respeita! Eu tô trabalhando.'],
      desconfiado: ['Vai embora, vai.'],
    },
    tchau: ['Até amanhã!', 'Vai com Deus, querido.'],
    notaEstado: {
      sede: 'Você tá com a boca rachada. Vai no chafariz, anda.',
      fome: 'Tá com fome, né? Tá na cara.',
      energia: 'Você tá caindo pelas tabelas. Descansa.',
    },
    dormindo: [],
    acordado: ['Ai, que susto!'],
  },
};
