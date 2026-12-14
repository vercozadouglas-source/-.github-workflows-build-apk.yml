// Definições de itens. use: efeitos ao usar; becomes: item que sobra depois de usar.
// color: cor provisória do objeto no mundo.
export const ITEMS = {
  garrafa_vazia: { name: 'Garrafa PET vazia', plural: 'garrafas PET vazias', stack: 3, color: 0xcfe3ea, desc: 'Dá para encher no bebedouro.' },
  garrafa_agua:  { name: 'Garrafa com água', plural: 'garrafas com água', stack: 3, color: 0x6fb7d9, verb: 'Beber', use: { sede: 35 }, becomes: 'garrafa_vazia', desc: 'Mata a sede. A garrafa fica com você.' },
  manga:         { name: 'Manga', plural: 'mangas', stack: 5, color: 0xe7a72c, verb: 'Comer', use: { fome: 18, sede: 6 }, desc: 'Caiu da mangueira da praça. Um pouco de comida e de água.' },
  pao:           { name: 'Pão', plural: 'pães', stack: 4, color: 0xc89455, verb: 'Comer', use: { fome: 25 }, desc: 'Pão francês embrulhado.' },
  lata_feijao:   { name: 'Lata de feijão', plural: 'latas de feijão', stack: 3, color: 0x9b3b2e, verb: 'Comer', use: { fome: 40, sede: -6 }, desc: 'Alimenta bem, mas é salgado: dá sede.' },
  papelao:       { name: 'Papelão', plural: 'papelões', stack: 4, color: 0xa98257, desc: 'Material. Dois viram uma cama.' },
  pano:          { name: 'Pano limpo', plural: 'panos limpos', stack: 3, color: 0xd9d2c4, desc: 'Material.' },
  curativo:      { name: 'Curativo', plural: 'curativos', stack: 3, color: 0xe9e6df, verb: 'Usar', use: { saude: 20 }, desc: 'Ajuda a recuperar a saúde.' },
  cama_papelao:  { name: 'Cama de papelão', plural: 'camas de papelão', stack: 1, color: 0xa98257, desc: 'Com ela, dormir fora do abrigo descansa mais.' },
  cafe:          { name: 'Copo de café', plural: 'copos de café', stack: 2, color: 0x4a2c1a, verb: 'Beber', use: { energia: 12, sede: 4 }, desc: 'Café da barraca da Dona Cida. Dá um ânimo.' },
  marmita:       { name: 'Marmita', plural: 'marmitas', stack: 2, color: 0xd9c7a0, verb: 'Comer', use: { fome: 45, sede: -3 }, desc: 'Arroz, feijão e um pedaço de frango. Ainda morna.' },
  pochete:       { name: 'Pochete com documentos', plural: 'pochetes', stack: 1, color: 0x3b3f52, quest: true, desc: 'Achada na ladeira. Dentro: o RG de Neide Conceição, a foto de um menino e um bilhete de ônibus. Não é sua.' },
  latinha:       { name: 'Latinha de alumínio', plural: 'latinhas de alumínio', stack: 10, color: 0xb9c2c9, desc: 'Amassada. Quem junta latinha troca: o Jorge, na Lapa, e o Damião, em Santa Teresa.' },
  suco_manga:    { name: 'Suco de manga', plural: 'sucos de manga', stack: 2, color: 0xf0b13c, verb: 'Beber', use: { sede: 40, fome: 15 }, becomes: 'garrafa_vazia', desc: 'Manga amassada na garrafa d\'água. Mata a sede e engana a fome.' },
  cigarro:       { name: 'Cigarro', plural: 'cigarros', stack: 10, color: 0xe6dccb, verb: 'Fumar', use: { energia: 4, sede: -3 }, desc: 'Avulso. Dá um ânimo curto e deixa a boca seca; cada um cobra um pouco da saúde. Também serve de gentileza com quem divide um lugar.' },
  baseado:       { name: 'Baseado', plural: 'baseados', stack: 3, color: 0xcfc6a4, verb: 'Fumar', use: {}, desc: 'Divide-se entre duas pessoas. Por umas 2 h anda devagar, com a tela quente; depois bate a larica e a fome cai mais rápido.' },
  papelote:      { name: 'Papelote', plural: 'papelotes', stack: 3, color: 0xf2f0ea, verb: 'Cheirar', use: {}, desc: 'Cocaína. Dá uma energia curta e cobra depois: queda de energia e saúde, e dependência rápida. Mais de uma dose em poucas horas faz muito mal.' },
  agasalho:      { name: 'Agasalho improvisado', plural: 'agasalhos improvisados', stack: 1, color: 0x7f6a8a, desc: 'Descansa mais ao dormir fora do abrigo.' },
};

/** Nome no meio da frase: só a primeira letra minúscula (preserva siglas como PET). */
export const lower = (id) => ITEMS[id].name[0].toLowerCase() + ITEMS[id].name.slice(1);
/** Quantidade + nome com plural: "1 pão", "2 pães". */
export const qty = (id, q) => `${q} ${q === 1 ? lower(id) : ITEMS[id].plural || lower(id)}`;
