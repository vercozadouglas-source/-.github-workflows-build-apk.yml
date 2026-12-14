import cida from './data/cida.js';
import jorge from './data/jorge.js';
import bia from './data/bia.js';
import kelly from './data/kelly.js';
import tiao from './data/tiao.js';
import neide from './data/neide.js';
import damiao from './data/damiao.js';
import catador from './data/catador.js';
import { LAPA_FIGURANTES } from './data/figurantes/lapa.js';
import { ST_FIGURANTES } from './data/figurantes/santaTeresa.js';

// Personagens da região Lapa. Novo NPC = novo arquivo em data/ + uma linha aqui.
export const LAPA_NPCS = [cida, jorge, bia, kelly, catador, ...LAPA_FIGURANTES];   // catador e o resto = figurantes (11.6); animais = kind 'animal'
// Todos os personagens do jogo (de todas as regiões): confiança e memória ficam no estado mesmo longe deles.
export const ST_NPCS = [tiao, neide, damiao, ...ST_FIGURANTES];          // Santa Teresa (etapa 10.3)
export const ALL_NPCS = [...LAPA_NPCS, ...ST_NPCS];
