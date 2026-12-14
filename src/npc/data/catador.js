// Welington: catador de latinha e papelão, trinta e poucos anos. FIGURANTE (11.6): sem retrato, sem missão, sem troca;
// conversa curta (src/npc/figurante.js). Trabalha de tarde, quando o Jorge já terminou a ronda, e vende o que juntou no ferro-velho.
// Nome e história provisórios (11.6 P2, piloto); não usa nenhum arquivo de personagem do usuário.
export default {
  id: 'catador',
  kind: 'figurante',
  name: 'Welington',
  gender: 'm',
  bio: 'Cata latinha e papelão na Lapa de tarde. Vende no ferro-velho do viaduto e diz que o saco nunca pesa tanto quanto a conta.',
  look: { rig: 'procedural', detail: 'leve', skin: 0x8a5a3c, top: 0xc9a227, legs: 0x34495e, extra: 0xc9a227, hair: 0x1e1612, height: 1.76,
    hairStyle: 'rente', sleeve: 'curta', collar: false, bag: 'mochila', bagColor: 0x7a8a4a, strapColor: 0x3a3a30,
    body: { shoulder: 1.05, chest: 1.02, waist: 0.96, hip: 0.98 }, shoe: 0x4a4038 },
  trust0: 0,
  mult: { ofendeu: 0.9, cumprimentou: 1.2 },
  agenda: [
    { from: 13, to: 17, spots: ['ruaO', 'ruaC', 'ruaL', 'ruaC'], every: 55, act: 'catando latinha pela rua', pose: 'em_pe' },
    { from: 17, to: 18.5, spot: 'viaS', act: 'levando o saco para o ferro-velho', pose: 'em_pe' },
    { from: 18.5, to: 20, spot: 'sinal', act: 'contando o que fez no dia', pose: 'em_pe' },
    { from: 20, to: 13, spot: 'saidaO', act: 'em casa', hidden: true },
  ],
  lines: {
    greet: {
      amigo: ['Opa, chegou o freguês! Hoje tá saindo lata, hein.', 'E aí, parceiro! Tá andando por aqui de novo.'],
      neutro: ['Boa tarde.', 'E aí. Tá procurando alguma coisa?'],
      desconfiado: ['Tô trabalhando, tá?', 'Hum. Fala.'],
    },
    horario: [
      { from: 13, to: 17, text: 'Hoje a rua tá fraca de lata. De manhã cedo é outro negócio.' },
      { from: 17, to: 20, text: 'Já vou levar o que juntei pro ferro-velho, antes que feche.' },
    ],
    chuva: ['Com essa chuva ninguém joga lata fora na rua. Embaixo do viaduto tem cobertura, se precisar.'],
    lembraOfensa: ['Ontem você falou comigo de um jeito que eu não gostei. Eu trabalho, não incomodo ninguém.'],
    lembraAjuda: ['Olha quem voltou! Lembro de você, quem ajuda a gente não esquece.'],
    respCumprimento: {
      amigo: ['Boa tarde pra você também! Dia bom é dia de saco cheio. De lata, né.'],
      neutro: ['Boa tarde.'],
      desconfiado: ['Hum. Boa tarde.'],
    },
    dicas: [
      'O ferro-velho fica na ponta sul do viaduto. Lata amassada ocupa menos lugar no saco.',
      'Quem chega cedo nas lixeiras pega mais lata. De tarde eu pego o que sobrou.',
      'Água de graça tem no bebedouro da praça. Levo a minha garrafa sempre.',
      'A Dona Cida tem a barraca na rua comercial. Vale chegar e perguntar, ela costuma ajudar quem tá precisando.',
      'Papelão limpo e seco vale mais. Molhou, perdeu.',
    ],
    ofendido: {
      amigo: ['Pensei que a gente se entendia.'],
      neutro: ['Tá bom. Eu sigo o meu caminho.'],
      desconfiado: ['Era o que eu esperava.'],
    },
    tchau: ['Se cuida.', 'Bom trabalho pra você também.'],
    notaEstado: {
      sede: 'Tá com a boca seca, hein. Bebedouro da praça, é de graça.',
      fome: 'Cara de fome. Tem a barraca da Dona Cida, na rua comercial.',
      energia: 'Tá morto de cansaço. Senta um pouco, que a rua não vai a lugar nenhum.',
    },
  },
};
