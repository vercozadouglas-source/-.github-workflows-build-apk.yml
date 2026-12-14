import { ST_NAV } from '../../../world/regions/santaTeresaNav.js';
import { falante, passante, animal, dia } from './base.js';

// Figurantes de Santa Teresa (11.6 P4). Nomes, aparências e falas provisórios. Quem aparece/some usa `escBaixo` (pé das escadinhas)
// ou a casa de quem mora na região. Mesmos nós do grafo ST_NAV, sem lugar novo.
const R = { region: 'santaTeresa', nav: ST_NAV };
const LARGO = ['largoO', 'largoC', 'largoL'];

export const valdir = falante({
  ...R, id: 'valdir', name: 'Seu Valdir', gender: 'm',
  bio: 'Carteiro de Santa Teresa há trinta anos. Sobe e desce essas ladeiras de cabeça e sabe quem mora onde, mesmo sem número na porta.',
  look: { rig: 'procedural', skin: 0x7a4e34, top: 0x2a5aa0, extra: 0xe8e4d8, legs: 0x1e2a44, hair: 0x9a9690, height: 1.7, hairStyle: 'rente', hat: 'chapeu', hatColor: 0x2a5aa0, sleeve: 'curta', collar: false, bag: 'tiracolo', bagColor: 0xd8a830, strapColor: 0x2a2a2a, shoe: 0x1e1e1e, body: { shoulder: 1.0, chest: 1.02, waist: 1.04, hip: 1.0 } },
  agenda: dia('escBaixo', [{ from: 7.5, to: 11, spots: [...LARGO, 'feiraN', 'largoC'], every: 52, act: 'entregando as cartas' }]),
  lines: {
    greet: { amigo: ['Bom dia! Carta pra você eu não tenho, mas um bom dia eu sempre tenho.', 'Ô, meu amigo! Santa Teresa hoje tá linda.'], neutro: ['Bom dia.', 'Pois não?'], desconfiado: ['Tô trabalhando, tá?', 'Hum. Bom dia.'] },
    horario: [{ from: 7.5, to: 11, text: 'Tenho que terminar a rota antes do almoço. A ladeira não perdoa.' }],
    chuva: ['Carta molhada é carta perdida. Hoje eu entrego com plástico.'],
    respCumprimento: { amigo: ['Bom dia! Que o dia seja leve.'], neutro: ['Bom dia.'], desconfiado: ['Bom dia…'] },
    dicas: ['A feira funciona de manhã. Depois do meio-dia, já desmontou.', 'Seu Tião ali do mirante é meu cliente mais antigo. Recebe jornal, carta e fofoca.', 'Água de graça tem no chafariz do largo. É da cidade e é de todo mundo.', 'Subir a ladeira devagar é mais esperto. Quem corre, cansa.'],
  },
});

export const lourdes = falante({
  ...R, id: 'lourdes', name: 'Dona Lourdes', gender: 'f',
  bio: 'Vende verdura e fruta na feira de Santa Teresa. Conhece a Neide desde menina e diz que a feira é a verdadeira sala de visita do bairro.',
  look: { rig: 'procedural', skin: 0x8a5a40, top: 0x4a8a5a, extra: 0xe8e0d0, legs: 0x5a4a3a, hair: 0x8a8480, height: 1.58, hairStyle: 'preso', sleeve: 'curta', collar: false, apron: 0xe8e0d0, body: { shoulder: 0.92, chest: 1.06, waist: 1.02, hip: 1.1 }, shoe: 0x3a3a3a },
  agenda: dia('casaNeide', [{ from: 7.5, to: 13, spot: 'feiraO', act: 'arrumando a banca de verdura' }]),
  lines: {
    greet: { amigo: ['Meu filho! Leva uma fruta, que hoje eu tô generosa.', 'Chegou! Tava falando de você agora.'], neutro: ['Bom dia. Verdura fresquinha!', 'Pois não?'], desconfiado: ['Se for só olhar, pode olhar.', 'Hum.'] },
    horario: [{ from: 7.5, to: 13, text: 'Feira boa é feira cedo. Depois do meio-dia já não tem o que escolher.' }],
    chuva: ['Chuva espanta freguês. Mas verdura bem coberta não perde.'],
    respCumprimento: { amigo: ['Bom dia, meu bem! Deus te proteja.'], neutro: ['Bom dia.'], desconfiado: ['Bom dia…'] },
    dicas: ['A Neide faz suco de manga que é uma bênção. Pede com ela, de manhã.', 'Cheiro de coentro fresco é o melhor despertador que existe.', 'Aqui na feira ninguém passa fome: sempre sobra verdura, a gente dá pra quem precisa.', 'Quem ajuda a gente a desmontar a banca, leva sempre uma sacolinha.'],
  },
});

const T = (id, name, gender, look, agenda, balao, extra = {}) => passante({ ...R, id, name, gender, look: { rig: 'procedural', ...look }, agenda, lines: { balao, ...extra } });

export const turistaST = T('turistaST', 'Turista', 'f', { skin: 0xe8c8a8, top: 0xe85a7a, extra: 0xe8e8e8, legs: 0xc8b890, hair: 0x8a5a2a, height: 1.68, hairStyle: 'preso', hat: 'chapeu', hatColor: 0xe8e0c0, sleeve: 'regata', collar: false, bag: 'tiracolo', bagColor: 0x7a5a3a, strapColor: 0x3a2a2a, shoe: 0xe8e0d0, body: { shoulder: 0.92, chest: 1.02, waist: 0.92, hip: 1.06 } },
  dia('escBaixo', [{ from: 10, to: 14, spot: 'mirante', act: 'fotografando a vista do mirante' }, { from: 14, to: 16.5, spot: 'escBaixo', act: 'descendo a ladeira' }]),
  ['Que vista incrível! Santa Teresa é um sonho.', 'Aqui o bonde passa mesmo? Que charme!'], { chuva: ['Que azar, justo hoje choveu. Mas ainda assim é lindo.'] });

export const moradora = T('moradora', 'Moradora com sacola', 'f', { skin: 0x6a4630, top: 0xe8c840, extra: 0xe8e0d0, legs: 0x4a4a5a, hair: 0x2a2018, height: 1.62, hairStyle: 'crespo', sleeve: 'curta', collar: false, bag: 'tiracolo', bagColor: 0xc86a3a, strapColor: 0x3a2a22, body: { shoulder: 0.92, chest: 1.04, waist: 0.96, hip: 1.08 }, shoe: 0x3a3a3a },
  dia('casaNeide', [{ from: 8, to: 12, spots: ['feiraN', 'feiraLado', 'largoC', 'largoO'], every: 42, act: 'fazendo a feira' }, { from: 16, to: 19, spots: ['largoL', 'largoC', 'feiraN'], every: 42, act: 'voltando pra casa' }]),
  ['Bom dia! A feira hoje tá boa, hein.', 'Tô voltando pra casa com a sacola cheia.', 'Esse largo é o coração do bairro.'], { chuva: ['Chuva de novo… vou me abrigar e já volto pra casa.'] });

export const estudanteST = T('estudanteST', 'Estudante', 'm', { skin: 0x8a5a3c, top: 0x5a8ad0, extra: 0xe8e8e8, legs: 0x2a3a5a, hair: 0x1a1a1a, height: 1.7, hairStyle: 'rente', sleeve: 'curta', collar: false, bag: 'mochila', bagColor: 0x3a3a4a, strapColor: 0x2a2a2a, shoe: 0xe8e8e8, body: { shoulder: 0.96, chest: 0.96, waist: 0.92, hip: 0.96 } },
  dia('casaTiao', [{ from: 6, to: 7.8, spot: 'escBaixo', depois: 'escBaixo', act: 'descendo para a escola' }, { from: 12.4, to: 14.3, spot: 'casaTiao', depois: 'casaTiao', act: 'subindo da escola' }]),
  ['Tô atrasado! O ônibus não espera.', 'Ladeira de manhã é treino de perna.'], {});

export const passeador = T('passeador', 'Morador passeando', 'm', { skin: 0xc09070, top: 0xa05a3a, extra: 0xe8e0d0, legs: 0x4a5a4a, hair: 0xb0aaa0, height: 1.72, hairStyle: 'rente', sleeve: 'curta', collar: false, shoe: 0x3a3a3a, body: { shoulder: 1.0, chest: 1.04, waist: 1.08, hip: 1.0 } },
  dia('casaNeide', [{ from: 17, to: 19.5, spots: ['largoC', 'chafariz', 'largoL', 'ladeiraB'], every: 40, act: 'passeando com o cachorro' }]),
  ['Boa tarde! O Caramelo não aguenta ficar em casa, né, Caramelo?', 'Esse cachorro conhece o bairro melhor que eu.'], {});

export const idosa = T('idosa', 'Senhora com cesta', 'f', { skin: 0x7a5236, top: 0x8a5a9a, extra: 0xe8e0d0, legs: 0x5a4a5a, hair: 0xd8d4cc, height: 1.56, hairStyle: 'preso', sleeve: 'longa', collar: false, bag: 'tiracolo', bagColor: 0xc8a050, strapColor: 0x5a3a2a, body: { shoulder: 0.88, chest: 1.04, waist: 1.04, hip: 1.08 }, shoe: 0x3a3a3a, stoop: 0.14 },
  dia('casaNeide', [{ from: 15, to: 18, spots: ['largoO', 'largoC', 'largoL', 'largoC'], every: 42, act: 'indo à padaria' }]),
  ['Boa tarde, filho. Cuidado nessa ladeira, que ela não perdoa.', 'No meu tempo o bonde passava aqui toda hora.'], { chuva: ['Essa chuva me pegou sem guarda-chuva… com licença.'] });

export const jovem = T('jovem', 'Jovem com violão', 'm', { skin: 0xa07a58, top: 0x6a4a8a, extra: 0xe8e8e8, legs: 0x3a4a5a, hair: 0x1a1a1a, height: 1.74, hairStyle: 'crespo', sleeve: 'curta', collar: false, shoe: 0xe0d8c8, body: { shoulder: 0.96, chest: 0.96, waist: 0.9, hip: 0.96 } },
  dia('casaNeide', [{ from: 16, to: 20, spot: 'bancoN', pose: 'sentado', act: 'dedilhando um violão' }]),
  ['Tô ensaiando uma música nova. Fica à vontade pra ouvir.', 'Esse largo tem uma acústica boa, né?'], { chuva: ['Violão e chuva não combinam. Já vou embora.'] });

export const caramelo = animal({
  ...R, id: 'caramelo', name: 'Caramelo', bio: 'Cachorro caramelo do bairro. Passeia à tarde com o dono e de manhã inspeciona a feira.',
  look: { species: 'cao', color: 0xc8905a, color2: 0xe8d8b8, size: 1.05 },
  agenda: [
    { from: 0, to: 8, spot: 'casaNeide', hidden: true, act: 'em casa' },
    { from: 8, to: 12, spots: ['feiraN', 'feiraLado', 'largoC'], every: 40, pose: 'em_pe', act: 'inspecionando a feira' },
    { from: 12, to: 17, spot: 'bancoL', pose: 'deitado', act: 'dormindo ao sol' },
    { from: 17, to: 19.5, spots: ['largoC', 'chafariz', 'largoL', 'ladeiraB'], every: 35, pose: 'em_pe', act: 'passeando com o dono' },
    { from: 19.5, to: 24, spot: 'casaNeide', hidden: true, act: 'em casa' },
  ],
});

export const pretinha = animal({
  ...R, id: 'pretinha', name: 'Pretinha', bio: 'Gata preta da vizinhança. Divide o dia entre a varanda e a ladeira.',
  look: { species: 'gato', color: 0x2a2a30, color2: 0x2a2a30, size: 1.0 },
  agenda: [
    { from: 6, to: 14, spot: 'varandaSent', pose: 'sentado', act: 'tomando sol na varanda' },
    { from: 14, to: 19, spot: 'ladeiraM', pose: 'sentado', act: 'vigiando a ladeira' },
    { from: 19, to: 24, spot: 'casaTiao', hidden: true, act: 'em casa' },
    { from: 0, to: 6, spot: 'casaTiao', hidden: true, act: 'em casa' },
  ],
});

export const ST_FIGURANTES = [valdir, lourdes, turistaST, moradora, estudanteST, passeador, idosa, jovem, caramelo, pretinha];
