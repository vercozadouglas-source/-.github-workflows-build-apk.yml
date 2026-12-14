import { falante, passante, animal, dia } from './base.js';

// Figurantes da Lapa (11.6 P3). Nomes, aparências e falas provisórios, sem ficha do usuário. Quem aparece/some usa `saidaO` (borda oeste da rua).

export const raimundo = falante({
  id: 'raimundo', name: 'Seu Raimundo', gender: 'm',
  bio: 'Gari da Comlurb há vinte e dois anos. Começa antes do sol e conhece cada lixeira da Lapa pelo nome.',
  look: { rig: 'procedural', skin: 0x6a4630, top: 0xe8761a, extra: 0xe8761a, legs: 0x2f3a4a, hair: 0x2a2018, height: 1.7, sleeve: 'longa', collar: false, hat: 'chapeu', hatColor: 0xe8761a,
    body: { shoulder: 1.04, chest: 1.04, waist: 1.04, hip: 1.0 }, shoe: 0x2a2a2a },
  agenda: dia('saidaO', [{ from: 5, to: 9, spots: ['ruaO', 'ruaC'], every: 40, act: 'varrendo a rua' }]),
  lines: {
    greet: { amigo: ['Bom dia, meu amigo! Rua limpa, cabeça limpa.', 'Opa! Cuidado que o chão tá molhado.'], neutro: ['Bom dia.', 'Dá licença que eu tô varrendo.'], desconfiado: ['Tô trabalhando.', 'Pode passar, mas sem sujar.'] },
    horario: [{ from: 5, to: 9, text: 'Madrugada e manhã é comigo. Depois das nove a rua já é de todo mundo.' }],
    chuva: ['Com chuva dobra o serviço. Entupiu bueiro, é comigo.'],
    respCumprimento: { amigo: ['Bom dia! Hoje o dia vai ser bom, sinto.'], neutro: ['Bom dia.'], desconfiado: ['Hum. Bom dia.'] },
    dicas: ['O bebedouro da praça é limpo todo dia. Pode beber sem medo.', 'Quem cata lata: de manhã cedo, depois dos bares, a lixeira tá cheia. Eu passo antes, mas deixo o que é reciclável do lado.',
      'Trabalho de gari ninguém vê quando tá bom, só quando falta. É assim com muita coisa.', 'Papelão limpo e dobrado, o pessoal da coleta paga melhor. Eu aprendi com um colega.'],
  },
});

export const lucia = falante({
  id: 'lucia', name: 'Dona Lúcia', gender: 'f',
  bio: 'Vende água gelada, bala e doce na rua comercial. Diz que a Lapa é a melhor praça de vendas do Rio e que ninguém a convence do contrário.',
  look: { rig: 'procedural', skin: 0x9a6a48, top: 0xd8b040, extra: 0xd8b040, legs: 0x5a4a6a, hair: 0x3a2a22, height: 1.6, sleeve: 'curta', collar: false, hairStyle: 'preso', bag: 'tiracolo', bagColor: 0x3a6aa0,
    strapColor: 0x2a2a2a, body: { shoulder: 0.94, chest: 1.06, waist: 1.02, hip: 1.1 }, shoe: 0xe0dad0 },
  agenda: dia('saidaO', [{ from: 10, to: 18, spots: ['ruaC', 'sinal', 'ruaC', 'ruaL'], every: 70, act: 'vendendo água e bala' }]),
  lines: {
    greet: { amigo: ['Meu bem! Tá com sede? Hoje eu te dou a água gelada.', 'Olha quem chegou! Senta aqui um pouquinho.'], neutro: ['Boa tarde. Água gelada?', 'Oi, querido.'], desconfiado: ['Se não vai comprar, deixa eu trabalhar, tá?', 'Hum.'] },
    horario: [{ from: 10, to: 14, text: 'Hoje tá quente: a água gelada sai que nem pão.' }, { from: 14, to: 18, text: 'Já vendi quase tudo. Falta pouco pra eu ir pra casa.' }],
    chuva: ['Com chuva eu vendo mais guarda-chuva do que água. Mas hoje esqueci o guarda-chuva!'],
    respCumprimento: { amigo: ['Boa tarde, meu bem! Deus abençoe.'], neutro: ['Boa tarde.'], desconfiado: ['Boa tarde…'] },
    dicas: ['Sede é o pior: sempre acha o bebedouro da praça. É de graça e é gelada de manhã.', 'A Dona Cida faz o melhor café da Lapa. Mas chega cedo, que acaba.',
      'Eu levanto às quatro pra encher a caixa de isopor. Quem não madruga não vende na Lapa.', 'De noite tem outra Lapa: mais gente, mais música, mais cuidado. Anda sempre onde tem luz.'],
  },
});

export const tonico = falante({
  id: 'tonico', name: 'Tonico', gender: 'm',
  bio: 'Já foi entregador de gás. Perdeu o emprego, depois a casa, e hoje dorme sob o viaduto. Fala pouco, mas de música entende.',
  look: { rig: 'procedural', skin: 0x7a5236, top: 0x6a7a5a, extra: 0xb0a898, legs: 0x4a4a52, hair: 0x2a2a2a, height: 1.74, hairStyle: 'crespo', sleeve: 'longa', collar: false, bag: true, bagColor: 0x7a7060,
    body: { shoulder: 0.98, chest: 0.96, waist: 0.96, hip: 0.98 }, shoe: 0x3a3a3a, stoop: 0.06 },
  agenda: [
    { from: 7, to: 11, spot: 'becoS', pose: 'sentado', act: 'tomando um café que alguém deixou' },
    { from: 11, to: 15, spots: ['pracaC', 'ruaC'], every: 75, pose: 'em_pe', act: 'circulando pela praça' },
    { from: 15, to: 19, spots: ['ruaL', 'viaRua'], every: 90, pose: 'em_pe', act: 'andando até o viaduto' },
    { from: 19, to: 23, spot: 'viaRua', pose: 'sentado', act: 'se ajeitando para a noite sob o viaduto' },
    { from: 23, to: 24, spot: 'viaS', pose: 'deitado', act: 'dormindo' },
    { from: 0, to: 7, spot: 'viaS', pose: 'deitado', act: 'dormindo' },
  ],
  lines: {
    greet: { amigo: ['E aí, parceiro! Tá com uma cara boa hoje.', 'Chega mais. Hoje eu tô de bom humor.'], neutro: ['Fala.', 'Boa tarde.'], desconfiado: ['Não tenho nada pra você.', 'Hum.'] },
    horario: [{ from: 7, to: 11, text: 'Dia começa devagar pra mim. Primeiro o café, depois o resto.' }, { from: 19, to: 24, text: 'Já tô me ajeitando. Noite sob o viaduto: o chão é duro, mas não molha.' }],
    chuva: ['Chuva é a pior. Embaixo do viaduto não pinga, e é pra lá que eu vou.'],
    lembraOfensa: ['Você foi grosso comigo. A rua ensina a lembrar.'],
    lembraAjuda: ['Você de novo! Quem ajuda a gente aqui a gente guarda no peito.'],
    respCumprimento: { amigo: ['Boa pra você também! Tá tudo certo?'], neutro: ['Boa tarde.'], desconfiado: ['Hum. Boa.'] },
    dicas: ['Eu era entregador de gás. Subia escada com botijão nas costas. Não era mole, mas tinha salário.', 'Água de graça é no bebedouro da praça. Eu levo uma garrafa vazia e encho.',
      'Tem um violão velho que o Jorge guarda. Se um dia você achar corda, me avisa.', 'Dormir sob o viaduto é melhor que no relento, mas chega cedo, que a vaga acaba.'],
    ofendido: { amigo: ['Pensei que você era diferente.'], neutro: ['Tá bom. Cada um no seu canto.'], desconfiado: ['Esperado.'] },
  },
});

export const rosangela = falante({
  id: 'rosangela', name: 'Rosângela', gender: 'f',
  bio: 'Foi cozinheira de restaurante até fechar. Hoje cata papelão, guarda as coisas num carrinho e jura que ainda faz o melhor arroz do Rio.',
  look: { rig: 'procedural', skin: 0x5a3a28, top: 0x9a4a5a, extra: 0xd8d0c0, legs: 0x3a3a46, hair: 0xb0aaa0, height: 1.58, hairStyle: 'preso', sleeve: 'longa', collar: false, apron: 0xc8c0b0,
    body: { shoulder: 0.9, chest: 1.04, waist: 1.0, hip: 1.1 }, shoe: 0x4a4038, stoop: 0.1 },
  agenda: [
    { from: 6, to: 12, spot: 'descanso', pose: 'sentado', act: 'tomando café requentado' },
    { from: 12, to: 17, spots: ['becoN', 'becoS'], every: 80, pose: 'em_pe', act: 'juntando papelão' },
    { from: 17, to: 21, spot: 'topoL', pose: 'em_pe', act: 'olhando a cidade lá de cima' },
    { from: 21, to: 24, spot: 'descanso', pose: 'deitado', act: 'dormindo' },
    { from: 0, to: 6, spot: 'descanso', pose: 'deitado', act: 'dormindo' },
  ],
  lines: {
    greet: { amigo: ['Ô, meu filho! Chega aqui que eu te conto uma coisa.', 'Que bom te ver. Tá comendo direito?'], neutro: ['Boa tarde, meu bem.', 'Oi. Precisa de algo?'], desconfiado: ['Eu não quero confusão.', 'Pode ir seguindo.'] },
    horario: [{ from: 6, to: 12, text: 'De manhã eu tomo meu café com calma. Quem tem pressa de manhã perde o melhor do dia.' }, { from: 17, to: 24, text: 'Eu gosto de ver a cidade acender daqui de cima. Dá vontade de cozinhar pra todo mundo.' }],
    chuva: ['Chuva molha o papelão e acaba com o dia. Eu fico na marquise até passar.'],
    respCumprimento: { amigo: ['Boa tarde, meu bem! Deus te guarde.'], neutro: ['Boa tarde.'], desconfiado: ['Boa tarde…'] },
    dicas: ['A marquise lá no fim do beco é o lugar mais sossegado pra dormir. Eu durmo lá há meses.', 'Papelão dobrado e seco vale mais. Quem entende de papelão, não passa fome.',
      'Eu cozinhava em restaurante. Sei fazer arroz com o que tiver: quando alguém me dá alho, eu faço festa.', 'Lá do alto da escadaria dá pra ver a cidade inteira. De graça, e ninguém cobra.'],
  },
});

// Transeuntes: uma fala e o aviso fecha
const T = (id, name, gender, look, agenda, balao, extra = {}) => passante({ id, name, gender, look: { rig: 'procedural', ...look }, agenda, lines: { balao, ...extra } });

export const estudante = T('estudante', 'Estudante', 'f', { skin: 0xa07a58, top: 0x3a6aa0, extra: 0xe8e8e8, legs: 0x2a3a5a, hair: 0x1e1612, height: 1.62, hairStyle: 'crespo', sleeve: 'curta', collar: false, bag: 'mochila', bagColor: 0xc84a3a, strapColor: 0x2a2a2a, body: { shoulder: 0.9, chest: 1.0, waist: 0.92, hip: 1.0 }, shoe: 0xe8e8e8 },
  dia('saidaO', [{ from: 6.5, to: 7.85, spot: 'viaRua', depois: 'viaRua', act: 'indo para a escola' }, { from: 12.2, to: 13.55, spot: 'saidaO', depois: 'saidaO', act: 'voltando da escola' }]),
  ['Tô atrasada pra prova!', 'Desculpa, tô com pressa. A aula já vai começar.'], { horario: [{ from: 12, to: 14, text: 'Saí agora da escola. Só quero chegar em casa e comer.' }] });

export const terno = T('terno', 'Homem de terno', 'm', { skin: 0xc09070, top: 0x3a3e4a, extra: 0xe8e4dc, legs: 0x3a3e4a, hair: 0x4a3a30, height: 1.78, hairStyle: 'rente', sleeve: 'longa', collar: true, shoe: 0x1a1a1a, body: { shoulder: 1.04, chest: 1.0, waist: 1.0, hip: 0.98 } },
  dia('saidaO', [{ from: 7, to: 8.35, spot: 'viaRua', depois: 'viaRua', act: 'indo para o trabalho' }, { from: 17, to: 18.35, spot: 'saidaO', depois: 'saidaO', act: 'voltando do trabalho' }]),
  ['Com licença, tô atrasado para uma reunião.', 'Não posso parar agora, desculpa.'], { horario: [{ from: 17, to: 20, text: 'Dia longo. Só quero chegar em casa.' }] });

export const sacola = T('sacola', 'Moça com sacolas', 'f', { skin: 0xd0a880, top: 0xc84a6a, extra: 0xe8e0d8, legs: 0x4a5a7a, hair: 0x6a4a2a, height: 1.66, hairStyle: 'preso', sleeve: 'regata', collar: false, bag: 'tiracolo', bagColor: 0x2a2a2a, strapColor: 0x2a2a2a, body: { shoulder: 0.9, chest: 1.04, waist: 0.9, hip: 1.06 }, shoe: 0xb04a3a },
  dia('saidaO', [{ from: 10, to: 16, spots: ['ruaC', 'sinal', 'ruaC', 'ruaL', 'ruaC', 'ruaO'], every: 66, act: 'passeando pelas lojas' }]),
  ['Oi! Você sabe onde fica a loja de tecidos? Ah, deixa, eu acho.', 'Achei um vestido em promoção. Hoje eu mereço!'], { chuva: ['Esqueci o guarda-chuva… vou me abrigar ali na marquise.'] });

export const entregador = T('entregador', 'Entregador', 'm', { skin: 0x8a5a3c, top: 0xe04040, extra: 0xe04040, legs: 0x2a2a32, hair: 0x1a1a1a, height: 1.7, hairStyle: 'rente', sleeve: 'curta', collar: false, bag: 'mochila', bagColor: 0xe04040, strapColor: 0x2a2a2a, shoe: 0x2a2a2a, body: { shoulder: 1.0, chest: 0.98, waist: 0.92, hip: 0.96 } },
  dia('saidaO', [{ from: 11, to: 14, spots: ['ruaO', 'ruaC'], every: 40, act: 'fazendo entregas' }, { from: 18, to: 22, spots: ['ruaC', 'ruaO'], every: 40, act: 'fazendo entregas' }]),
  ['Entrega! Posso passar?', 'Hoje tá corrido: mais três pedidos e eu encerro.', 'Se atrasar a nota cai. Desculpa!'], {});

export const turistaLapa = T('turistaLapa', 'Turista', 'm', { skin: 0xe8c8a8, top: 0x3aa0c0, extra: 0xe8e8d8, legs: 0xc8b890, hair: 0xc8a050, height: 1.8, hairStyle: 'curto', hat: 'chapeu', hatColor: 0xe8e0c0, sleeve: 'curta', collar: false, bag: 'tiracolo', bagColor: 0x4a3a2a, strapColor: 0x2a2a2a, shoe: 0xe8e0d0, body: { shoulder: 1.02, chest: 1.02, waist: 1.04, hip: 1.0 } },
  dia('topoL', [{ from: 10, to: 16, spots: ['topoL', 'topo', 'patamar', 'escadaPe', 'pracaC', 'escadaPe', 'patamar', 'topo'], every: 40, act: 'passeando pela escadaria e pela praça' }]),
  ['Que escadaria linda! Dá pra ver a cidade toda lá de cima?', 'Perdão, você fala inglês? Ah, tudo bem. Obrigado!'], { chuva: ['Que pena, a chuva estragou meu passeio. Vou esperar aqui.'] });

export const noite = T('noite', 'Passante da noite', 'm', { skin: 0x9a6a48, top: 0x2a2a3a, extra: 0xe8e0d0, legs: 0x1a1a22, hair: 0x1a1a1a, height: 1.72, hairStyle: 'rente', sleeve: 'longa', collar: false, shoe: 0x1a1a1a, body: { shoulder: 1.0, chest: 1.0, waist: 0.98, hip: 0.98 } },
  dia('viaRua', [{ from: 0.5, to: 1.85, spot: 'saidaO', depois: 'saidaO', act: 'voltando da noitada' }, { from: 20, to: 21.35, spot: 'viaRua', depois: 'viaRua', act: 'saindo para a noite' }]),
  ['A noite aqui é boa. Mas anda sempre onde tem luz, tá?', 'Vou pegar um ônibus. Boa noite!'], {});

export const pipoca = animal({
  id: 'pipoca', name: 'Pipoca', bio: 'Vira-lata caramelo que anda pela Lapa e é de todo mundo e de ninguém.',
  look: { species: 'cao', color: 0xc0884a, color2: 0xe8d8b8, size: 1.0 },
  agenda: [
    { from: 6, to: 10, spots: ['pracaC', 'ruaC', 'sinal'], every: 62, pose: 'em_pe', act: 'farejando a praça' },
    { from: 10, to: 13, spot: 'sinal', pose: 'sentado', act: 'esperando um petisco' },
    { from: 13, to: 17, spots: ['viaRua', 'ruaL'], every: 62, pose: 'em_pe', act: 'rodando pela rua' },
    { from: 17, to: 20, spots: ['ruaL', 'ruaC'], every: 50, pose: 'em_pe', act: 'voltando para o viaduto' },
    { from: 20, to: 24, spot: 'viaN', pose: 'deitado', act: 'dormindo perto do Jorge' },
    { from: 0, to: 6, spot: 'viaN', pose: 'deitado', act: 'dormindo perto do Jorge' },
  ],
});

export const mingau = animal({
  id: 'mingau', name: 'Mingau', bio: 'Gato cinza do beco. Escolhe os lugares onde bate sol.',
  look: { species: 'gato', color: 0x8a8a90, color2: 0xe8e4e0, size: 1.0 },
  agenda: [
    { from: 6, to: 11, spot: 'descanso', pose: 'sentado', act: 'tomando sol' },
    { from: 11, to: 15, spot: 'becoN', pose: 'sentado', act: 'vigiando o beco' },
    { from: 15, to: 19, spot: 'becoS', pose: 'sentado', act: 'esperando o fim do dia' },
    { from: 19, to: 24, spot: 'marq1', pose: 'deitado', act: 'dormindo na marquise' },
    { from: 0, to: 6, spot: 'marq1', pose: 'deitado', act: 'dormindo na marquise' },
  ],
});

// 11.7a V4 (PROVISÓRIO): Rafa, da vida noturna da Lapa. Não é morador de rua: é de onde vêm as substâncias (docs/PLANO_11.7a.md D6).
// Nunca oferece sozinho: só depois que o jogador pergunta se ele tem alguma coisa. Baseado de graça (um por noite); a primeira dose é por conta dele; depois R$ 20.
export const rafa = falante({
  id: 'rafa', name: 'Rafa', gender: 'm', shopLabel: 'Perguntar se ele tem alguma coisa', oferece: true,
  bio: 'Trabalha em bar da Lapa e vive da noite desde os dezoito. Conhece todo mundo, gosta de conversar e não julga ninguém. Sabe bem o preço do que vende e avisa.',
  look: { rig: 'procedural', skin: 0xc89a70, top: 0x2a2438, extra: 0x2a2438, legs: 0x1a1a22, hair: 0x1e1612, height: 1.76, hairStyle: 'curto', sleeve: 'curta', collar: false, bag: 'tiracolo', bagColor: 0x4a2a2a, strapColor: 0x2a2a2a,
    body: { shoulder: 1.0, chest: 0.98, waist: 0.94, hip: 0.98 }, shoe: 0xe8e0d0 },
  agenda: [
    { from: 3, to: 22, spot: 'saidaO', hidden: true, act: 'em casa' },
    { from: 22, to: 3, spots: ['ruaC', 'sinal'], every: 45, pose: 'em_pe', act: 'na noite da Lapa' },
  ],
  lines: {
    greet: { amigo: ['Fala, meu camarada! A noite tá boa hoje.', 'Opa! Chega, chega.'], neutro: ['E aí. Noite calma, né?', 'Fala.'], desconfiado: ['Tô na minha.', 'Hum.'] },
    horario: [{ from: 22, to: 24, text: 'Começou agora. A Lapa só acorda depois das dez.' }, { from: 0, to: 3, text: 'De madrugada a Lapa é outra: quem sobra é quem não tem pressa.' }],
    chuva: ['Chuva espanta a freguesia. Fico mais quieto.'],
    respCumprimento: { amigo: ['Boa, meu irmão. Fica de olho: a noite é comprida.'], neutro: ['Boa noite.'], desconfiado: ['Hum. Boa.'] },
    dicas: ['De madrugada, anda onde tem luz e gente. Beco escuro, nem pensar.', 'Quem usa pó sem saber o que tá fazendo se arrebenta. Se for usar, nunca duas vezes seguidas.', 'Eu não empurro nada pra ninguém. Quem quer, pergunta. Quem não quer, tá tudo certo também.', 'Tem muita gente sozinha na noite. Um café quente vale mais que qualquer outra coisa.'],
    vende: 'Tenho uns baseados pra dividir, de graça. E tem pó, mas olha: eu não aconselho, e ninguém precisa. A primeira é por minha conta; depois, vinte. Pensa bem.',
    vendeu: 'Tá aí. Guarda direito e vai com calma. Uma de cada vez, sempre.',
    baseado: ['Toma. Divide com calma, e depois bate a fome.', 'Pega esse. Um por noite, que eu não sou pai de ninguém, mas tem limite.'],
    primeira: ['A primeira é por minha conta. Depois custa vinte, e vicia rápido, ouvi? Se bater a vontade, fala comigo, mas antes vai no CAPS.'],
    ofendido: { amigo: ['Pensei que a gente se entendia.'], neutro: ['Tá bom. Sem treta.'], desconfiado: ['Era esperado.'] },
  },
});
// 11.7a V5 (PROVISÓRIO): Padre Anselmo, velho, prega na escadaria de manhã ("o fim está próximo"). Quem para e conversa ouve outra coisa: a dúvida, o cansaço,
// e, no domingo (dia 7, 14…), pão dividido da paróquia (docs/PLANO_11.7a.md D9). Sem caricatura: ele é sincero nas duas coisas.
export const anselmo = falante({
  id: 'anselmo', name: 'Padre Anselmo', gender: 'm', domingo: { item: 'pao', label: 'Aceitar um pão que ele divide' },
  bio: 'Padre da paróquia há quase quarenta anos. Prega na escadaria porque acredita que o fim do mundo está perto, e conversa com quem para porque já não tem tanta certeza de nada, só de que gente cansada precisa de ouvido.',
  look: { rig: 'procedural', skin: 0xd8b090, top: 0x1c1c22, extra: 0x1c1c22, legs: 0x1c1c22, hair: 0xd8d4cc, height: 1.68, hairStyle: 'curto', sleeve: 'longa', collar: true, shoe: 0x1a1a1a, stoop: 0.14,
    body: { shoulder: 0.94, chest: 1.0, waist: 1.02, hip: 1.0 } },
  agenda: dia('saidaO', [
    { from: 6.5, to: 10.5, spot: 'patamar', act: 'pregando na escadaria' },
    { from: 16, to: 18, spot: 'topoL', act: 'olhando a cidade, cansado' },
  ]),
  lines: {
    greet: { amigo: ['Ah, é você. Senta, se quiser. Hoje eu não pregaria nem pra mim.', 'Que bom que parou. De manhã falo pro vento; o senhor me escuta.'],
      neutro: ['“O fim está próximo, meus filhos…” Ah. Bom dia. Pode falar comigo, não precisa ficar com medo do sermão.', 'Bom dia. Eu só estou gritando um pouco; é costume.'],
      desconfiado: ['Deus te abençoe.', 'Paz.'] },
    horario: [{ from: 6.5, to: 10.5, text: '“O fim está próximo!” Hm, desculpa, é força do hábito. Bom dia.' }, { from: 16, to: 18, text: 'À tarde eu desço a escadaria devagar. Minhas pernas pregam menos que eu.' }],
    chuva: ['Com chuva o povo some da escadaria. Eu prego mais baixo e rezo mais por eles.'],
    respCumprimento: { amigo: ['Que Deus te guarde, meu filho. E se Ele estiver ocupado, eu guardo.'], neutro: ['Bom dia. Deus abençoe.'], desconfiado: ['Hum. Paz.'] },
    dicas: ['Eu anuncio o fim do mundo há trinta anos. Às vezes duvido do tamanho do meu aviso. Mas ver gente sozinha eu garanto que não é mentira.',
      'Toda semana sobra pão na paróquia. Domingo eu divido na escadaria, sem pergunta e sem sermão. Ninguém precisa merecer pão.',
      'Rezar não paga conta, eu sei. Mas conversar com quem está cansado de tudo já resolveu mais coisa do que muito sermão meu.',
      'Se você precisar de um lugar quieto, a igreja fica aberta de dia. Ninguém pede nada.'],
    domingo: ['Hoje é domingo: dia de dividir o pão.', 'Domingo. Sobrou pão da paróquia, e eu ia jogar fora.'],
    pegou: ['Come com calma. Se sobrar, guarda.', 'Fica com Deus. E volta, se quiser. Não é pelo pão.'],
    ofendido: { amigo: ['Eu perdoo. Mas dói quando vem de quem a gente respeita.'], neutro: ['Que Deus te perdoe. Eu já perdoei.'], desconfiado: ['Paz.'] },
  },
});

export const LAPA_FIGURANTES = [raimundo, lucia, tonico, rosangela, rafa, anselmo, estudante, terno, sacola, entregador, turistaLapa, noite, pipoca, mingau];
