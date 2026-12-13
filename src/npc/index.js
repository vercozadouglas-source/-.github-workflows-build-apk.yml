import cida from './data/cida.js';
import jorge from './data/jorge.js';
import bia from './data/bia.js';

// Personagens da região Lapa. Novo NPC = novo arquivo em data/ + uma linha aqui.
export const LAPA_NPCS = [cida, jorge, bia];
// Todos os personagens do jogo (de todas as regiões): confiança e memória ficam no estado mesmo longe deles.
export const ALL_NPCS = [...LAPA_NPCS];
