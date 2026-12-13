import { START_MINUTES } from './clock.js';

// Estado do jogo: só dados simples, serializáveis (base do save da etapa 7).
export function createState() {
  return {
    version: 1,
    time: START_MINUTES,                                     // minutos de jogo
    needs: { sede: 80, fome: 75, energia: 85, saude: 100 },  // 0..100 (100 = bem)
    health: { causes: {} },                                  // perda de saúde acumulada por causa
    inventory: { slots: 8, items: [] },                      // [{ id, qty }]
    world: { pickups: {} },                                  // id -> minuto em que reaparece (ausente = disponível)
    stats: { desmaios: 0 },
  };
}
