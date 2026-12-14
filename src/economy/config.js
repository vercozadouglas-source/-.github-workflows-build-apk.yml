// Economia (11.5): todos os números num só lugar. Dinheiro em CENTAVOS (inteiro). Proposta aprovada em docs/ECONOMIA_11.5.md.
// "Folga, não riqueza": um dia normal de catação paga ~1 dia de pão; o máximo teórico ~1,8 dia.

/** Comprador de recicláveis (ferro-velho, ponta sul do viaduto da Lapa). Preço por unidade; faixa cheia e meia faixa por dia. */
export const BUYER = {
  open: 8, close: 17,                       // horas
  prices: {
    latinha:       { price: 10, full: 10, half: 10 },
    garrafa_vazia: { price: 12, full: 10, half: 10 },
    papelao:       { price: 20, full: 10, half: 10 },
  },
};

/** O que cada pessoa vende por dinheiro, com limite por dia. */
export const SHOPS = {
  cida:  [{ item: 'pao', price: 100, perDay: 4 }, { item: 'cafe', price: 150, perDay: 2 }],
  neide: [{ item: 'manga', price: 150, perDay: 4 }],
  lucia: [{ item: 'cigarro', price: 100, perDay: 3 }],
  rafa:  [{ item: 'papelote', price: 2000, perDay: 2 }],   // 11.7a V4: caro de propósito (um dia de catação paga ~R$ 3 de pão)   // 11.7a: cigarro avulso, a R$ 1,00, até 3 por dia
};

/** Quantas vezes por dia cada troca item-por-item acontece (estoque da pessoa). Sem valor: 1. */
export const TRADE_PER_DAY = 1;
