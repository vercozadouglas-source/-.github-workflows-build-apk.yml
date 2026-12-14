// Bia: na rua há poucos meses, faz malabares no sinal. Otimista e ansiosa; às vezes pede ajuda.
export default {
  id: 'bia',
  name: 'Bia',
  gender: 'f',
  portrait: 'assets/portraits/bia.png',
  bio: 'Saiu de casa há quatro meses, depois de uma briga que não gosta de contar. Faz malabares no sinal e guarda cada moeda num pote. Quer voltar a estudar.',
  look: { rig: 'procedural', skin: 0x7a4a30, top: 0x6b4a2e, legs: 0x4f79a8, extra: 0x6b4a2e, hair: 0x2a1a12, height: 1.64, hat: 'cabelo',
    // 11.9b: corpo procedural (retrato: cabelo crespo na altura do ombro, regata marrom); mochila e as 3 bolinhas dos malabares
    hairStyle: 'crespo', sleeve: 'regata', collar: false, bag: 'mochila', bagColor: 0x4a5560, strapColor: 0x30363c,
    body: { shoulder: 0.88, chest: 1.04, waist: 0.86, hip: 1.04 }, shoe: 0xd8d4cc, juggle: true },
  trust0: 5,
  mult: { ajudou: 1.3, ofendeu: 1.2, acordou: 0.5, deu_item: 1.1 },
  agenda: [
    { from: 8, to: 16, spot: 'sinal', act: 'fazendo malabares no sinal', pose: 'malabares' },
    { from: 16, to: 19, spot: 'mirante', act: 'olhando a cidade do mirante', pose: 'em_pe' },
    { from: 19, to: 21, spot: 'pracaC', act: 'contando as moedas do dia', pose: 'em_pe' },
    { from: 21, to: 8, spot: 'marq1', act: 'dormindo', pose: 'deitado' },
  ],
  needsWaterAfter: 12,          // depois do meio-dia, pede água (uma vez por dia)
  wants: { garrafa_agua: 8, manga: 6, pao: 8, cafe: 6 },
  help: {
    amigo: { item: 'manga', text: 'Toma, eu peguei duas hoje cedo. Divide comigo o dia, então.' },
    neutro: { item: null, text: 'Eu queria, juro. Mas eu tô contando moeda pra comer amanhã. O bebedouro da praça funciona, pelo menos.' },
    desconfiado: { item: null, text: 'Desculpa. Não dá.' },
  },
  lines: {
    // 11.7a V4: amiga que vê a dependência da cocaína pesar fala do CAPS AD (serviço público, de graça). Sem sermão.
    caps: ['Posso falar uma coisa sem você ficar bravo? Eu vi o que o pó fez com um primo meu. Tem o CAPS AD, aqui perto do centro: é de graça, ninguém te julga, e eu vou contigo, se quiser.'],
    greet: {
      amigo: ['Ei! Achei que você não vinha hoje.', 'Olha você aí! Senta, me conta do teu dia.'],
      neutro: ['Oi. Quer ver um truque? Brincadeira… ou não.', 'Oi! Tudo bem?'],
      desconfiado: ['…Oi. Precisa de alguma coisa?', 'Prefiro ficar na minha hoje.'],
    },
    lembraOfensa: ['Ontem você me tratou mal. Eu fiquei pensando nisso a noite toda.'],
    lembraAjuda: ['Você me salvou ontem, sabia? Eu tava passando mal de sede.', 'Eu contei pra Dona Cida que você me ajudou. Ela disse que você é gente boa.'],
    respCumprimento: {
      amigo: ['Bom dia pra você! Hoje vou bater meu recorde no sinal.'],
      neutro: ['Oi! Dia de calor, hein.'],
      desconfiado: ['Oi.'],
    },
    dicas: [
      'O sinal da rua comercial é o melhor. O pessoal dos carros às vezes dá moeda, às vezes dá sermão.',
      'Do mirante dá pra ver o Cristo, sabia? Eu subo lá todo fim de tarde.',
      'Eu durmo na marquise, depois do beco. É mais tranquilo. A gente se protege.',
      'Quero voltar a estudar. Terminar o ensino médio. Tá no pote, ó: cada moeda é uma aula.',
      'O Jorge parece bravo, mas foi ele que me ensinou onde ficar quando cheguei.',
    ],
    pedeAgua: ['Desculpa pedir… você tem um pouco de água? Tô no sol desde cedo e a minha acabou.'],
    jaAjudou: ['Você já me ajudou hoje. Agora é minha vez de me virar.'],
    obrigado: ['Sério? Obrigada! Você não sabe o quanto isso ajuda.', 'Nossa… valeu mesmo.'],
    obrigadoAgua: ['Ai, que alívio. Obrigada, de verdade. Eu não vou esquecer.'],
    semAgua: ['Tudo bem, eu dou um jeito. Obrigada por ouvir, pelo menos.'],
    ofereceAgua: ['Você tá pálido. Toma, bebe um pouco da minha água.'],
    ofendido: {
      amigo: ['Por que você tá falando assim comigo?'],
      neutro: ['Nossa. Tá bom, então.'],
      desconfiado: ['Eu sabia.'],
    },
    tchau: ['Tchau! Se cuida.', 'Até mais!'],
    notaEstado: {
      sede: 'Você tá precisando de água, hein. O bebedouro da praça funciona.',
      fome: 'Você comeu hoje? Eu sei como é, às vezes a gente esquece.',
      energia: 'Tá com cara de quem não dorme faz tempo. Se quiser, pergunta se dá pra dormir na marquise comigo.',
    },
    dormindo: ['Bia dorme na marquise, abraçada à mochila, os malabares do lado.'],
    acordado: ['Ai! Que susto… Ah, é você. Aconteceu alguma coisa?'],
  },
};
