import { LAPA } from './regions/lapa.js';
import { MEIER } from './regions/meier.js';
import { SANTA_TERESA } from './regions/santaTeresa.js';
import { prepareRegion } from './respawn.js';

// Registro de regiões. Nova região = novo arquivo em regions/ + uma linha aqui.
// Formato: { id, name, sectors, spawn, wake, pois (portais incluídos), pickups, npcs }.
export const REGIONS = { [LAPA.id]: LAPA, [SANTA_TERESA.id]: SANTA_TERESA, [MEIER.id]: MEIER };
for (const def of Object.values(REGIONS)) prepareRegion(def);   // 11.10: zona e cota diária de cada item
export const DEFAULT_REGION = LAPA.id;
export const regionDef = (id) => REGIONS[id] || REGIONS[DEFAULT_REGION];
