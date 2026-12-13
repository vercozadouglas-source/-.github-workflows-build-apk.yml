import { START_MINUTES } from './clock.js';

// Estado do jogo: só dados simples, serializáveis (base do save da etapa 7).
export function createState(seed = (Math.random() * 2 ** 32) >>> 0) {
  return {
    version: 1,
    region: 'lapa',                                          // região onde a pessoa está (src/world/regions.js)
    time: START_MINUTES,                                     // minutos de jogo
    needs: { sede: 80, fome: 75, energia: 85, saude: 100 },  // 0..100 (100 = bem)
    health: { causes: {} },                                  // perda de saúde acumulada por causa
    inventory: { slots: 8, items: [] },                      // [{ id, qty }]
    world: { pickups: {}, permissoes: {} },                  // pickups: id -> minuto em que reaparece (ausente = disponível)
                                                             // permissoes: lugar -> true (ex.: dormir no barraco do Jorge)
    events: { garoa: {}, feitos: {}, marmita: {}, clima: {} }, // eventos do mundo (etapa 6); clima: tempo de cada dia (11.2b)
    missions: {},                                            // progresso das missões (etapa 6)
    rng: seed >>> 0,                                         // semente do sorteio (src/core/rng.js)
    stats: { desmaios: 0 },
    money: 0,                                                // 11.5: centavos (save antigo sem o campo: 0)
  };
}
