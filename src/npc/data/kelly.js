// Kelly (PROVISÓRIO: nome, aparência e falas). Mora no vão atrás da caçamba, no fim do viaduto. Plano 11.7a (docs/PLANO_11.7a.md).
// Adulta, 27 anos (ela diz). De Queimados; manda dinheiro para a mãe; quer tirar a carteira de motorista.
// De noite trabalha na esquina da rua comercial. O trabalho nunca aparece na tela: ela fala dele com naturalidade e com limites.
export default {
  id: 'kelly',
  name: 'Kelly',
  gender: 'f',
  bio: 'Tem 27 anos e veio de Queimados. Manda dinheiro todo mês para a mãe e guarda o resto para tirar a carteira de motorista. De noite trabalha na esquina; de dia dorme no vão que achou atrás da caçamba, onde ninguém mexe nas coisas dela.',
  look: { rig: 'procedural', skin: 0xb07a58, top: 0xb83a5a, extra: 0xb83a5a, legs: 0x2f3f5f, hair: 0x2a1812, height: 1.66, hairStyle: 'preso', sleeve: 'regata', collar: false,
    bag: 'tiracolo', bagColor: 0x3a2a2a, strapColor: 0x3a2a2a, body: { shoulder: 0.9, chest: 1.04, waist: 0.88, hip: 1.06 }, shoe: 0xe8e0d8 },
  trust0: 0,
  mult: { ajudou: 1.2, ofendeu: 1.4, acordou: 1.6, deu_item: 1.2, vizinho: 1 },
  agenda: [
    { from: 3.75, to: 5, spot: 'vaoCama', act: 'voltando para o vão', pose: 'em_pe' },
    { from: 5, to: 12, spot: 'vaoCama', act: 'dormindo', pose: 'deitado' },
    { from: 12, to: 15, spot: 'barraca', act: 'almoçando na barraca da Dona Cida', pose: 'em_pe' },
    { from: 15, to: 19, spot: 'pracaC', act: 'descansando na praça', pose: 'em_pe' },
    { from: 19, to: 21, spot: 'sinal', act: 'conversando com a Bia perto do sinal', pose: 'em_pe' },
    { from: 21, to: 3.75, spot: 'esquina', act: 'na esquina, de olho na rua', pose: 'em_pe', busy: true },
  ],
  wants: { cigarro: 6, cafe: 6, pao: 6, marmita: 9, manga: 4, curativo: 8, garrafa_agua: 6 },
  help: {
    amigo: { item: 'cafe', text: 'Sobrou café da térmica. Toma, tá quentinho ainda. Amigo meu não passa vontade.' },
    neutro: { item: null, text: 'Hoje tô contando cada real, flor. A conta da minha mãe vence dia 10. Mas o bebedouro da praça é de graça.' },
    desconfiado: { item: null, text: 'Não dá.' },
  },
  lines: {
    greet: {
      amigo: ['Oi, meu bem! Sentou aqui, vai contando como foi o dia.', 'Olha quem apareceu. Tá com cara de quem precisa de um café.'],
      neutro: ['Oi. Tudo bem?', 'E aí. Dia comprido, né?'],
      desconfiado: ['Oi. Pode falar, mas rapidinho.', 'O que foi?'],
    },
    lembraOfensa: ['Eu não esqueci como você falou comigo. Pode melhorar.'],
    lembraAjuda: ['Eu lembrei de você ontem. Obrigada de novo, viu? Não é todo mundo que faz.'],
    respCumprimento: {
      amigo: ['Bom dia, bonito. Dormiu bem?'],
      neutro: ['Oi, tudo bem.'],
      desconfiado: ['Oi.'],
    },
    dicas: [
      'Na Lapa, de madrugada, ande onde tem luz e gente. O trecho do beco, depois das duas, eu não passo.',
      'Eu sou de Queimados. Pego o dinheiro, mando metade pra minha mãe e guardo o resto. Quero tirar a carteira. Dirigir van, quem sabe.',
      'De noite eu tô trabalhando. Não fica rondando meu ponto, que atrapalha. De dia a gente conversa à vontade.',
      'A Dona Cida faz um café que levanta defunto. Se chegar antes das dez, ela ainda tem.',
      'Tem lugar nesta cidade que é mais seguro do que parece. Depende de quem você conhece.',
      'Não me pergunta de onde eu tiro minha força. Eu mesma não sei. Mas tiro.',
    ],
    jaAjudou: ['Você já me ajudou hoje. Agora cada um na sua.'],
    obrigado: ['Ah, que gentil. Obrigada, viu?', 'Puxa. Não precisava. Mas aceito, claro.'],
    obrigadoAgua: ['Obrigada, meu bem. Tava seca.'],
    semAgua: ['Tudo bem. Eu dou um jeito.'],
    ofendido: {
      amigo: ['Quê? Você tá falando comigo assim? Depois de tudo?'],
      neutro: ['Olha o tom. Eu não mereço isso.'],
      desconfiado: ['Eu sabia. Some.'],
    },
    tchau: ['Se cuida. Sério.', 'Beijo. Até a próxima.'],
    notaEstado: {
      sede: 'Você tá com cara de sede. Bebe água antes de qualquer coisa.',
      fome: 'Come alguma coisa, vai. Fome dá mau humor.',
      energia: 'Tá cansado, hein. Dormir ao relento acaba com qualquer um.',
    },
    dormindo: ['Kelly dorme no colchão do vão, de costas para a porta, o sapato do lado.'],
    acordado: ['Hã? Que horas são? …Ah, é você. É importante?'],
    // de noite, na esquina: ela atende, mas pede para voltar de dia. Se o jogador insiste na mesma noite, é ronda: ela anota.
    ocupada: {
      amigo: ['Agora não, bonito, tô trabalhando. De dia a gente conversa, combinado?'],
      neutro: ['Tô trabalhando agora. Aparece de dia que eu converso.'],
      desconfiado: ['Tô trabalhando. Vai embora.'],
    },
    ocupadaDeNovo: ['Eu pedi. Não fica rondando meu ponto, que atrapalha o meu trabalho. Vai.'],
  },
};
