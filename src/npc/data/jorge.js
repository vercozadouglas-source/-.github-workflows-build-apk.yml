// Jorge: ex-pedreiro, na rua há anos, vive sob o viaduto. Desconfiado no começo, humor seco, conhece o bairro.
export default {
  id: 'jorge',
  name: 'Jorge',
  gender: 'm',
  portrait: 'assets/portraits/jorge.png',
  bio: 'Foi pedreiro até a obra parar e o joelho não aguentar. Está na rua há sete anos. Conhece cada canto da Lapa, e quase ninguém conhece ele.',
  look: { rig: 'procedural', skin: 0x7a5236, top: 0xa08a68, legs: 0x6c6a66, extra: 0x3f5a7a, hair: 0xd8cfb8, height: 1.72, hat: 'chapeu',
    hatColor: 0xc8b48a, beard: true, beardColor: 0xa8a196, bag: true },   // 11.9a: chapéu de aba mole cor de areia, barba curta, sacola de ráfia (corpo procedural)
  trust0: -20,
  mult: { cumprimentou: 0.5, perguntou: 0.7, deu_item: 1.2, ajudou: 1.3, ofendeu: 0.8 },
  agenda: [
    { from: 6, to: 12, spots: ['ruaL', 'ruaC', 'ruaO', 'ruaC'], every: 50, act: 'catando recicláveis', pose: 'em_pe' },
    { from: 12, to: 17, spot: 'becoMeio', act: 'descansando no beco', pose: 'sentado' },
    { from: 17, to: 20.5, spot: 'viaN', act: 'arrumando as coisas', pose: 'em_pe' },
    { from: 20.5, to: 6, spot: 'jorgeCama', act: 'dormindo', pose: 'deitado' },
  ],
  wants: { cigarro: 5, lata_feijao: 12, pao: 10, curativo: 8, cafe: 8, manga: 5 },
  tradeMin: 'neutro',
  trades: [
    { give: { manga: 2 }, get: { curativo: 1 } },
    { give: { garrafa_vazia: 2 }, get: { papelao: 1 }, amigo: { garrafa_vazia: 1 }, perDay: 2 },
    { give: { latinha: 6 }, get: { lata_feijao: 1 }, amigo: { latinha: 4 } },   // etapa 10.4: ele junta latinha para vender
  ],
  help: {
    amigo: { item: 'papelao', text: 'Leva esse papelão. Seco, que é o que importa. E dorme sempre com as costas pra parede.' },
    neutro: { item: null, text: 'Ajuda? Te dou o melhor conselho que tenho: água no bebedouro, manga no canteiro, e nunca dorme no meio do caminho.' },
    desconfiado: { item: null, text: 'Cada um com seus problemas, parceiro.' },
  },
  lines: {
    greet: {
      amigo: ['E aí, sobrevivente. Ainda inteiro?', 'Chega mais. Hoje o dia tá bom pra papelão.'],
      neutro: ['Fala.', 'Tá procurando alguma coisa?'],
      desconfiado: ['Não tenho nada pra você.', 'Já falei: me deixa.'],
    },
    lembraOfensa: ['Você de novo. Ontem não foi legal, não. A rua tem memória.'],
    lembraAjuda: ['Aquele rango de ontem caiu bem. Não precisava. Mas caiu bem.', 'Você é dos que lembram dos outros. Isso é raro aqui.'],
    respCumprimento: {
      amigo: ['Bom dia pra você também. Viu, eu ainda sei ser educado.'],
      neutro: ['…Bom dia.'],
      desconfiado: ['Hum.'],
    },
    dicas: [
      'O barraco de zinco ali embaixo do viaduto é onde eu guardo meu material. Quem dorme lá, dorme com a minha licença.',
      'Papelão aparece na frente das lojas no fim do dia. Quem chega primeiro leva.',
      'A marquise lá depois do beco é o lugar mais tranquilo pra descansar. Pouca gente passa.',
      'Eu era pedreiro. Ajudei a levantar metade desses prédios aí. Hoje nem me deixam usar o banheiro.',
      'A Dona Cida troca garrafa por pão. Ela é dura, mas é justa.',
      'Latinha eu junto pra vender no ferro-velho. Se achar, me traz: seis latinhas, te dou uma lata de feijão. De manhã cedo, depois da noitada, as lixeiras dos bares tão cheias.',
      'Essa Bia… ela vai sair dessa. Tem cabeça. Só precisa que alguém acredite.',
    ],
    jaAjudou: ['Hoje já dei o que tinha. Amanhã a gente vê.'],
    obrigado: ['…Valeu. Sério.', 'Isso aqui vai me segurar o dia todo. Obrigado.'],
    semTroca: ['Eu não faço negócio com quem eu não conheço.'],
    trocaFeita: ['Fechado. Troca justa.'],
    semEstoque: 'Hoje já fechei esse negócio contigo, parceiro. Amanhã tem mais.',
    ofendido: {
      amigo: ['Pensei que você era diferente.'],
      neutro: ['Tá bom. Segue teu caminho.'],
      desconfiado: ['Era isso que eu esperava.'],
    },
    tchau: ['Se cuida.', 'Vai na paz.'],
    notaEstado: {
      sede: 'Tua boca tá rachando. Bebedouro da praça. Agora.',
      fome: 'Tá com fome, né? Dá pra ver. Canteiro da praça tem manga.',
      energia: 'Tu tá morto de cansaço. Senta num banco, pelo menos. Dormir no meio do caminho é pedir problema.',
    },
    dormindo: ['Jorge dorme encolhido no colchonete, o chapéu cobrindo o rosto.'],
    acordado: ['Quê?! …Ah, é você. Que é que foi, no meio da noite?'],
  },
};
