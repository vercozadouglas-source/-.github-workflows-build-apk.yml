// Dona Cida: ambulante, vende café e pão na praça. Acolhedora e firme; não tolera grosseria.
export default {
  id: 'cida',
  name: 'Dona Cida',
  gender: 'f',
  portrait: 'assets/portraits/cida.png',
  bio: 'Vende café e pão na praça há vinte anos. Criou três filhos assim. Mora longe e pega dois ônibus para chegar antes do sol.',
  look: { rig: 'procedural', skin: 0x6b4630, top: 0x8f86c9, legs: 0x3f5f9a, extra: 0xd8cbb8, hair: 0x4f86b8, height: 1.58, hat: 'turbante',
    // 11.9b: corpo procedural (retrato: turbante azul, blusa lilás, avental claro de alças)
    hatColor: 0x4f86b8, hatColor2: 0x9a7cc4, hairStyle: 'nenhum', sleeve: 'curta', collar: false, apron: 0xe9e3d6,
    body: { shoulder: 0.93, chest: 1.08, waist: 1.0, hip: 1.12 }, shoe: 0x4a3a30 },
  trust0: 10,
  mult: { ofendeu: 1.4, deu_item: 0.8 },
  agenda: [
    { from: 5.5, to: 12, spot: 'barraca', act: 'vendendo café e pão', pose: 'em_pe' },
    { from: 12, to: 18, spots: ['ruaC', 'ruaL', 'ruaO', 'ruaC'], every: 45, act: 'recolhendo garrafas para reciclar', pose: 'em_pe' },
    { from: 18, to: 5.5, spot: 'saidaO', act: 'em casa', hidden: true },
  ],
  wants: { garrafa_vazia: 5, manga: 4, pao: 1 },
  trades: [
    { give: { garrafa_vazia: 2 }, get: { pao: 1 }, amigo: { garrafa_vazia: 1 }, perDayAmigo: 2 },   // 11.5: 1 por dia (amiga: 2)
    { give: { manga: 2 }, get: { cafe: 1 } },
  ],
  help: {
    amigo: { item: 'pao', text: 'Toma, meu bem. Sobrou do café da manhã. E não me agradece, não, que eu fico sem graça.' },
    neutro: { item: null, text: 'Dar eu não posso, que eu também conto moeda. Mas me traz garrafa PET que eu troco por pão. Duas garrafas, um pão.' },
    desconfiado: { item: null, text: 'Depois do jeito que você me tratou? Hoje não.' },
  },
  lines: {
    // 11.7a V4: quem aparece com cheiro de maconha ouve isso (só fala; não muda a confiança)
    cheiro: ['Que cheiro é esse em você, meu filho? Não me leva a mal: aqui na barraca, não. Lava o rosto e volta.', 'Hum. Eu conheço esse cheiro. Respeito, mas aqui não, tá? Tem criança que passa.'],
    greet: {
      amigo: ['Olha quem apareceu! Senta um pouco, que o café tá quente.', 'Bom te ver, meu bem. Tá se cuidando?'],
      neutro: ['Bom dia. Café, pão… ou só passando?', 'Pois não?'],
      desconfiado: ['Hum. Fala logo, que eu tô trabalhando.', 'Se for pra me desrespeitar de novo, pode seguir.'],
    },
    lembraOfensa: ['Ontem você foi muito grosso comigo. Eu não esqueço fácil, não.'],
    lembraAjuda: ['Você de novo! Aquelas garrafas me ajudaram, viu? Deus te pague.', 'Lembrei de você hoje cedo. Gente de bem a gente não esquece.'],
    respCumprimento: {
      amigo: ['Bom dia, bom dia! Hoje a praça tá animada.'],
      neutro: ['Bom dia. Dia corrido hoje.'],
      desconfiado: ['…Bom dia.'],
    },
    dicas: [
      'O bebedouro da praça é água boa. Não precisa comprar, não.',
      'A mangueira do canteiro tá carregada. Manga caída não é de ninguém.',
      'Eu reciclo garrafa PET. Cada garrafa vira um pouquinho de dinheiro no fim do mês.',
      'O Jorge, lá do viaduto, sabe tudo daqui. Ele é fechado, mas é gente boa.',
      'Essa menina dos malabares, a Bia… fico preocupada. Tão novinha.',
    ],
    jaAjudou: ['Hoje eu já te dei o que eu podia, meu bem.'],
    obrigado: ['Ah, obrigada! Isso aqui me ajuda mais do que você imagina.', 'Que gentileza. Fica com Deus.'],
    semTroca: ['Hoje não tô trocando nada.'],
    trocaFeita: ['Negócio fechado. Volta sempre.'],
    semEstoque: 'Pão eu só separo um por dia pra quem me traz garrafa, meu bem. Se quiser mais, eu vendo: um real.',
    vende: 'Pão a um real, café a um e cinquenta. Fresquinho.',
    vendeu: 'Taí. Bom proveito, meu bem.',
    ofendido: {
      amigo: ['Eu não acredito que você falou assim comigo.'],
      neutro: ['Olha o respeito! Eu tô trabalhando.'],
      desconfiado: ['Era só o que faltava.'],
    },
    tchau: ['Vai com Deus.', 'Até amanhã, se Deus quiser.'],
    notaEstado: {
      sede: 'Você tá com a boca seca, meu bem. Vai no bebedouro antes de qualquer coisa.',
      fome: 'Você comeu hoje? Tá com cara de quem não comeu.',
      energia: 'Você tá caindo de sono. Descansa um pouco ali na sombra.',
    },
    dormindo: [],
  },
};
